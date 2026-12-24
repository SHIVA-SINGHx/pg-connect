"""
PGConnect API — Auth and API route tests.
"""

import uuid

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.auth import create_email_verification_token, hash_password
from app.db.session import get_db
from app.main import app
from app.models.user import AccountStatus, User, UserRole


@pytest.mark.asyncio
async def test_auth_rejection_without_token():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/users/me")
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_invalid_bearer_token():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/users/me", headers={"Authorization": "Bearer invalid.jwt.token"})
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_login_requires_email_verification():
    user = User(
        id=uuid.uuid4(),
        auth_user_id="local-test-user",
        name="Test User",
        email="unverified@example.com",
        password_hash=hash_password("password123"),
        role=UserRole.USER,
        account_status=AccountStatus.ACTIVE,
        is_email_verified=False,
    )

    class Result:
        def scalar_one_or_none(self):
            return user

    class Session:
        async def execute(self, _statement):
            return Result()

    async def override_get_db():
        yield Session()

    app.dependency_overrides[get_db] = override_get_db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/api/v1/auth/login",
                json={"email": user.email, "password": "password123"},
            )
        assert response.status_code == 403
        assert response.json()["detail"] == "Please verify your email before signing in."
    finally:
        app.dependency_overrides.pop(get_db, None)


@pytest.mark.asyncio
async def test_verification_link_marks_email_verified():
    user = User(
        id=uuid.uuid4(),
        auth_user_id="local-verification-user",
        name="Test User",
        email="verify@example.com",
        role=UserRole.USER,
        account_status=AccountStatus.ACTIVE,
        is_email_verified=False,
    )

    class Session:
        async def get(self, _model, _user_id):
            return user

        async def commit(self):
            return None

    async def override_get_db():
        yield Session()

    app.dependency_overrides[get_db] = override_get_db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/api/v1/auth/verify-email",
                json={"token": create_email_verification_token(user)},
            )
        assert response.status_code == 200
        assert user.is_email_verified is True
    finally:
        app.dependency_overrides.pop(get_db, None)
