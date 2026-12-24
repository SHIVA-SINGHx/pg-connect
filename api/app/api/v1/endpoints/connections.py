"""
PGConnect API — Connections endpoints (Redis / L1 cached list).
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import AuthUserPayload, get_current_user, get_token_payload
from app.core.cache import cache_get, cache_set
from app.db.session import get_db
from app.models.interactions import Connection
from app.models.user import AccountStatus, User
from app.schemas.interaction import ConnectionCreate, ConnectionRead, ConnectionUpdate
from app.services.connection_service import ConnectionService

router = APIRouter()

CONNECTIONS_CACHE_TTL_SECONDS = 30


@router.get("", response_model=list[ConnectionRead])
async def get_my_connections(
    response: Response,
    token_payload: Annotated[AuthUserPayload, Depends(get_token_payload)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ConnectionRead]:
    """List all sent and received roommate connection requests (cached)."""
    cache_uid = token_payload.user_id or token_payload.auth_user_id
    cache_key = f"conn:user:{cache_uid}"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return [ConnectionRead.model_validate(item) for item in cached]

    conditions = [User.auth_user_id == token_payload.auth_user_id]
    try:
        conditions.append(User.id == uuid.UUID(token_payload.auth_user_id))
    except ValueError:
        pass
    user = (await db.execute(select(User).where(or_(*conditions)))).scalar_one_or_none()
    if not user or user.account_status != AccountStatus.ACTIVE:
        return []

    service = ConnectionService(db)
    items = await service.get_my_connections(user)
    await cache_set(
        cache_key,
        [item.model_dump(mode="json") for item in items],
        ttl_seconds=CONNECTIONS_CACHE_TTL_SECONDS,
    )
    response.headers["X-Cache"] = "MISS"
    return items


@router.post("", response_model=ConnectionRead, status_code=status.HTTP_201_CREATED)
async def send_connection_request(
    request_data: ConnectionCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Connection:
    """Send a new roommate connection request (initiates PENDING state)."""
    service = ConnectionService(db)
    return await service.send_request(current_user, request_data.receiver_id)


@router.patch("/{connection_id}", response_model=ConnectionRead)
async def update_connection_status(
    connection_id: uuid.UUID,
    update_data: ConnectionUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Connection:
    """Accept, reject, or block a connection request."""
    service = ConnectionService(db)
    return await service.update_status(connection_id, current_user, update_data.status)
