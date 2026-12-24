"""
PGConnect API — Real PostgreSQL-backed Authentication endpoints.
Supports Registration & Login for Seekers (USER) and PG Owners (PG_OWNER).
"""

import uuid
from typing import Annotated

import jwt
from aiosmtplib.errors import SMTPException
from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import (
    create_access_token,
    create_email_verification_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.core.cache import cache_invalidate
from app.core.config import get_settings
from app.db.session import get_db
from app.models.roommate import (
    FoodPreference,
    Occupation,
    ProfileVisibility,
    RoommateProfile,
    SleepSchedule,
    SmokingPreference,
)
from app.models.user import AccountStatus, User, UserRole
from app.schemas.user import UserRead
from app.services.email_service import email_delivery_configured, send_verification_email

router = APIRouter()


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=4, max_length=128)
    phone: str | None = None
    role: UserRole = UserRole.USER
    # Seeker fields
    target_area: str | None = None
    budget: int | None = None
    diet: str | None = None
    occupation: str | None = None
    company: str | None = None
    # Owner fields
    property_name: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)
    expected_role: UserRole | None = None


class RegisterResponse(BaseModel):
    email: EmailStr
    message: str


class GoogleAuthRequest(BaseModel):
    credential: str = Field(..., min_length=1)
    expected_role: UserRole | None = None


class EmailVerificationRequest(BaseModel):
    token: str = Field(..., min_length=1)


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


def _map_food(diet: str | None) -> FoodPreference:
    if not diet:
        return FoodPreference.ANY
    d = diet.strip().upper().replace("-", "_").replace(" ", "_")
    if "NON" in d:
        return FoodPreference.NON_VEGETARIAN
    if "VEG" in d:
        return FoodPreference.VEGETARIAN
    if "EGG" in d:
        return FoodPreference.EGGETARIAN
    return FoodPreference.ANY


def _add_default_profile(
    db: AsyncSession,
    user: User,
    area: str = "Gurgaon",
    occupation: Occupation = Occupation.WORKING_PROFESSIONAL,
    company: str = "Gurgaon NCR",
    budget_min: int = 9000,
    budget_max: int = 16000,
    food_preference: FoodPreference = FoodPreference.ANY,
) -> None:
    profile = RoommateProfile(
        user_id=user.id,
        bio=f"Hi! I'm {user.name}, looking for a verified PG or compatible flatmate near {area}.",
        occupation=occupation,
        company_or_college=company,
        budget_min=budget_min,
        budget_max=budget_max,
        preferred_areas=[area],
        move_in_flexible=True,
        food_preference=food_preference,
        sleep_schedule=SleepSchedule.FLEXIBLE,
        smoking_preference=SmokingPreference.NO_SMOKING,
        is_discoverable=True,
        profile_visibility=ProfileVisibility.PUBLIC,
    )
    db.add(profile)


async def _deliver_verification_email(user: User) -> None:
    try:
        await send_verification_email(
            user.email, user.name, create_email_verification_token(user)
        )
    except (SMTPException, OSError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Your account was created, but the verification email could not be sent. Please request a new verification email.",
        ) from exc


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register_user(
    data: RegisterRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RegisterResponse:
    """Register a new Seeker (USER) or PG Owner (PG_OWNER) in PostgreSQL."""
    if not email_delivery_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email verification is not configured. Contact the administrator.",
        )

    email_norm = data.email.strip().lower()
    existing = (
        await db.execute(select(User).where(func.lower(User.email) == email_norm))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )


    role = data.role if data.role in (UserRole.USER, UserRole.PG_OWNER) else UserRole.USER
    user_id = uuid.uuid4()
    user = User(
        id=user_id,
        auth_user_id=f"local-{user_id}",
        name=data.name.strip(),
        email=email_norm,
        phone=(data.phone or "").strip() or None,
        password_hash=hash_password(data.password),
        role=role,
        account_status=AccountStatus.ACTIVE,
        is_email_verified=False,
    )
    db.add(user)
    await db.flush()

    if role == UserRole.USER:
        budget_val = data.budget or 12000
        occ = Occupation.WORKING_PROFESSIONAL
        if data.occupation and "STUDENT" in data.occupation.upper():
            occ = Occupation.STUDENT

        _add_default_profile(
            db,
            user,
            area=data.target_area or "Gurgaon",
            occupation=occ,
            company=data.company or "Gurgaon NCR",
            budget_min=max(4000, budget_val - 3000),
            budget_max=budget_val + 4000,
            food_preference=_map_food(data.diet),
        )

    await db.commit()
    await db.refresh(user)
    if role == UserRole.USER:
        await cache_invalidate("matches:*")

    await _deliver_verification_email(user)
    return RegisterResponse(
        email=user.email,
        message="Account created. Check your email and verify it before signing in.",
    )


@router.post("/login", response_model=AuthResponse)
async def login_user(
    data: LoginRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    """Authenticate an existing Seeker or PG Owner against PostgreSQL."""
    email_norm = data.email.strip().lower()
    user = (
        await db.execute(select(User).where(func.lower(User.email) == email_norm))
    ).scalar_one_or_none()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before signing in.",
        )

    if user.account_status != AccountStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is {user.account_status.value.lower()}",
        )

    if data.expected_role and user.role != data.expected_role:
        role_label = "PG Owner" if user.role == UserRole.PG_OWNER else "Seeker"
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This email is registered as a {role_label}. Please switch to the {role_label} tab to sign in.",
        )

    token = create_access_token(user)
    return AuthResponse(access_token=token, user=UserRead.model_validate(user))


@router.post("/google", response_model=AuthResponse)
async def google_auth(
    data: GoogleAuthRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    settings = get_settings()
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured.",
        )

    try:
        claims = id_token.verify_oauth2_token(
            data.credential, GoogleRequest(), settings.google_client_id
        )
    except (ValueError, GoogleAuthError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google sign-in credential.",
        ) from exc

    email = claims.get("email")
    google_sub = claims.get("sub")
    if not email or not google_sub or claims.get("email_verified") is not True:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google did not provide a verified email address.",
        )

    user = (
        await db.execute(select(User).where(User.google_sub == google_sub))
    ).scalar_one_or_none()
    if not user:
        user = (
            await db.execute(
                select(User).where(func.lower(User.email) == str(email).strip().lower())
            )
        ).scalar_one_or_none()

    if user:
        if user.google_sub and user.google_sub != google_sub:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This email is already linked to another Google account.",
            )
        user.google_sub = google_sub
        user.is_email_verified = True
    else:
        role = (
            data.expected_role
            if data.expected_role in (UserRole.USER, UserRole.PG_OWNER)
            else UserRole.USER
        )
        user = User(
            id=uuid.uuid4(),
            auth_user_id=f"google-{google_sub}",
            google_sub=google_sub,
            name=str(claims.get("name") or str(email).split("@")[0])[:255],
            email=str(email).strip().lower(),
            avatar_url=str(claims.get("picture") or "")[:512] or None,
            role=role,
            account_status=AccountStatus.ACTIVE,
            is_email_verified=True,
        )
        db.add(user)
        await db.flush()
        if role == UserRole.USER:
            _add_default_profile(db, user)

    if user.account_status != AccountStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is {user.account_status.value.lower()}",
        )
    if data.expected_role and user.role != data.expected_role:
        role_label = "PG Owner" if user.role == UserRole.PG_OWNER else "Seeker"
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This email is registered as a {role_label}. Please switch to the {role_label} tab to sign in.",
        )

    await db.commit()
    await db.refresh(user)
    await cache_invalidate("matches:*")
    return AuthResponse(access_token=create_access_token(user), user=UserRead.model_validate(user))


@router.post("/verify-email")
async def verify_email(
    data: EmailVerificationRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, str]:
    settings = get_settings()
    try:
        claims = jwt.decode(
            data.token,
            settings.api_secret_key,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired.",
        ) from exc
    if claims.get("purpose") != "email_verification" or not claims.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired.",
        )

    user = await db.get(User, uuid.UUID(str(claims["sub"])))
    if not user or user.email != claims.get("email"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired.",
        )
    if not user.is_email_verified:
        user.is_email_verified = True
        await db.commit()
    return {"message": "Email verified. You can now sign in."}


@router.post("/resend-verification")
async def resend_verification(
    data: ResendVerificationRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, str]:
    if not email_delivery_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email verification is not configured. Contact the administrator.",
        )
    user = (
        await db.execute(
            select(User).where(func.lower(User.email) == data.email.strip().lower())
        )
    ).scalar_one_or_none()
    if user and not user.is_email_verified:
        await _deliver_verification_email(user)
    return {"message": "If that account needs verification, an email has been sent."}


@router.get("/me", response_model=UserRead)
async def get_auth_me(current_user: Annotated[User, Depends(get_current_user)]) -> UserRead:
    """Return currently authenticated user."""
    return UserRead.model_validate(current_user)
