"""
PGConnect API — Roommate Matches endpoint (Redis / L1 cached).
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import AuthUserPayload, get_token_payload
from app.core.cache import cache_get, cache_set
from app.db.session import get_db
from app.models.user import AccountStatus, User
from app.schemas.matching import MatchResponse
from app.services.matching_service import MatchingService

router = APIRouter()

MATCHES_CACHE_TTL_SECONDS = 60


@router.get("", response_model=MatchResponse)
@router.get("/roommates", response_model=MatchResponse)
async def get_roommate_matches(
    response: Response,
    token_payload: Annotated[AuthUserPayload, Depends(get_token_payload)],
    db: Annotated[AsyncSession, Depends(get_db)],
    min_score: int = Query(0, ge=0, le=100),
    limit: int = Query(50, ge=1, le=100),
) -> MatchResponse:
    """
    Computes deterministic roommate compatibility scores (0-100)
    for the current user against discoverable peers in Gurgaon.
    Cached via Redis (with fast in-memory fallback when Redis is offline).
    """
    cache_uid = token_payload.user_id or token_payload.auth_user_id
    cache_key = f"matches:user:{cache_uid}:{min_score}:{limit}"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return MatchResponse.model_validate(cached)

    # Resolve user only on cache miss
    conditions = [User.auth_user_id == token_payload.auth_user_id]
    try:
        conditions.append(User.id == uuid.UUID(token_payload.auth_user_id))
    except ValueError:
        pass
    current_user = (await db.execute(select(User).where(or_(*conditions)))).scalar_one_or_none()
    if not current_user or current_user.account_status != AccountStatus.ACTIVE:
        return MatchResponse(items=[], total=0)

    service = MatchingService(db)
    items = await service.get_matches_for_user(current_user, min_score=min_score, limit=limit)
    result = MatchResponse(items=items, total=len(items))

    await cache_set(cache_key, result.model_dump(mode="json"), ttl_seconds=MATCHES_CACHE_TTL_SECONDS)
    response.headers["X-Cache"] = "MISS"
    return result
