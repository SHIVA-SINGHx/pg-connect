"""
PGConnect API — Authentication and Authorization dependencies.
Handles real PBKDF2 password hashing, HS256 JWT issuing/verification,
optional Supabase JWT verification, and RBAC.
"""

import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
import structlog
from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.session import get_db
from app.models.user import AccountStatus, User, UserRole

logger = structlog.get_logger(__name__)
security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a 16-byte random salt."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    """Verify a plaintext password against a stored PBKDF2 hash."""
    if not stored_hash or "$" not in stored_hash:
        return False
    try:
        scheme, salt, expected_hex = stored_hash.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def create_access_token(user: User, expires_days: int = 7) -> str:
    """Issue a signed HS256 JWT token for an authenticated User."""
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user.id),
        "auth_user_id": user.auth_user_id,
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
        "iss": "pgconnect-api",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=expires_days)).timestamp()),
    }
    return jwt.encode(payload, settings.api_secret_key, algorithm="HS256")


def create_email_verification_token(user: User) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    return jwt.encode(
        {
            "sub": str(user.id),
            "email": user.email,
            "purpose": "email_verification",
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(hours=1)).timestamp()),
        },
        settings.api_secret_key,
        algorithm="HS256",
    )


class AuthUserPayload:
    def __init__(
        self,
        auth_user_id: str,
        email: str,
        name: str = "User",
        role: UserRole = UserRole.USER,
        user_id: str | None = None,
    ):
        self.auth_user_id = auth_user_id
        self.email = email
        self.name = name
        self.role = role
        self.user_id = user_id or auth_user_id


async def get_token_payload(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Security(security)]
) -> AuthUserPayload:
    """Decodes and validates JWT token (local HS256 or Supabase JWT)."""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    settings = get_settings()

    # 1. Try local PGConnect HS256 JWT first
    try:
        payload = jwt.decode(
            token,
            settings.api_secret_key,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        if payload.get("iss") == "pgconnect-api" and payload.get("sub"):
            role_str = str(payload.get("role") or "USER").upper()
            try:
                role = UserRole(role_str)
            except ValueError:
                role = UserRole.USER
            return AuthUserPayload(
                auth_user_id=str(payload.get("auth_user_id") or payload["sub"]),
                email=str(payload.get("email") or ""),
                name=str(payload.get("name") or "User"),
                role=role,
                user_id=str(payload["sub"]),
            )
    except jwt.PyJWTError:
        pass

    # 2. Supabase JWT validation fallback (only if configured)
    try:
        secret = settings.supabase_jwt_secret
        if secret and secret != "dev-supabase-jwt-secret-placeholder":
            payload = jwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
                headers={"WWW-Authenticate": "Bearer"},
            )

        auth_user_id = payload.get("sub")
        email = payload.get("email") or f"{auth_user_id}@user.supabase"
        user_metadata = payload.get("user_metadata", {})
        name = user_metadata.get("full_name") or user_metadata.get("name") or "PGConnect User"

        app_metadata = payload.get("app_metadata", {})
        role_str = app_metadata.get("role") or user_metadata.get("role") or "USER"
        try:
            role = UserRole(role_str.upper())
        except ValueError:
            role = UserRole.USER

        if not auth_user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has no subject identifier",
            )

        return AuthUserPayload(
            auth_user_id=str(auth_user_id),
            email=str(email),
            name=str(name),
            role=role,
        )
    except HTTPException:
        raise
    except jwt.PyJWTError as e:
        logger.warning("jwt_verification_failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired token: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    token_payload: Annotated[AuthUserPayload, Depends(get_token_payload)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Retrieves authenticated user from PostgreSQL."""
    conditions = [User.auth_user_id == token_payload.auth_user_id]
    try:
        uid = uuid.UUID(token_payload.auth_user_id)
        conditions.append(User.id == uid)
    except ValueError:
        pass

    stmt = select(User).where(or_(*conditions))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account not found. Please sign in or register.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.account_status != AccountStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is {user.account_status.value.lower()}",
        )

    return user


def require_role(*allowed_roles: UserRole):
    """Factory dependency for role-based access control."""

    async def role_checker(current_user: Annotated[User, Depends(get_current_user)]) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Action requires one of roles: {[r.value for r in allowed_roles]}",
            )
        return current_user

    return role_checker
