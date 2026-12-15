"""
PGConnect API — Real PostgreSQL-backed Authentication endpoints.
Supports Registration & Login for Seekers (USER) and PG Owners (PG_OWNER).
"""

from typing import Annotated
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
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


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register_user(
    data: RegisterRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    """Register a new Seeker (USER) or PG Owner (PG_OWNER) in PostgreSQL."""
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
        is_email_verified=True,
    )
    db.add(user)
    await db.flush()

    if role == UserRole.USER:
        budget_val = data.budget or 12000
        occ = Occupation.WORKING_PROFESSIONAL
        if data.occupation and "STUDENT" in data.occupation.upper():
            occ = Occupation.STUDENT

        profile = RoommateProfile(
            user_id=user.id,
            bio=f"Hi! I'm {user.name}, looking for a verified PG or compatible flatmate near {data.target_area or 'Gurgaon'}.",
            occupation=occ,
            company_or_college=data.company or "Gurgaon NCR",
            budget_min=max(4000, budget_val - 3000),
            budget_max=budget_val + 4000,
            preferred_areas=[data.target_area] if data.target_area else ["Cyber City"],
            move_in_flexible=True,
            food_preference=_map_food(data.diet),
            sleep_schedule=SleepSchedule.FLEXIBLE,
            smoking_preference=SmokingPreference.NO_SMOKING,
            is_discoverable=True,
            profile_visibility=ProfileVisibility.PUBLIC,
        )
        db.add(profile)

    await db.commit()
    await db.refresh(user)

    token = create_access_token(user)
    return AuthResponse(access_token=token, user=UserRead.model_validate(user))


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


@router.get("/me", response_model=UserRead)
async def get_auth_me(current_user: Annotated[User, Depends(get_current_user)]) -> UserRead:
    """Return currently authenticated user."""
    return UserRead.model_validate(current_user)
