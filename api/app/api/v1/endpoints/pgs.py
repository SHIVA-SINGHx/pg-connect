"""
PGConnect API — PG Listings endpoints (Redis / L1 cached read paths).
"""

import math
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, require_role
from app.core.cache import cache_get, cache_set
from app.db.session import get_db
from app.models.listing import Amenity, GenderPreference
from app.models.user import User, UserRole
from app.schemas.interaction import InterestCreate, InterestRead, PublicPGInterestRead
from app.schemas.listing import (
    AmenityRead,
    PGListingCreate,
    PGListingRead,
    PGListingSearchResult,
    PGListingUpdate,
)
from app.services.pg_service import PGService

router = APIRouter()

PG_LIST_TTL = 60
PG_DETAIL_TTL = 60
PG_INTERESTS_TTL = 30
AMENITIES_TTL = 3600


@router.get("/amenities", response_model=list[AmenityRead])
async def list_amenities(
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[AmenityRead]:
    """List available amenities for PG listings (cached 1 hour)."""
    cache_key = "pg:amenities"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return [AmenityRead.model_validate(a) for a in cached]

    rows = list((await db.execute(select(Amenity).order_by(Amenity.name.asc()))).scalars().all())
    items = [AmenityRead.model_validate(a) for a in rows]
    await cache_set(cache_key, [a.model_dump(mode="json") for a in items], ttl_seconds=AMENITIES_TTL)
    response.headers["X-Cache"] = "MISS"
    return items


@router.get("", response_model=PGListingSearchResult)
async def search_pgs(
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    area: str | None = Query(None, description="Gurgaon area name (e.g. Sector 22, Cyber City)"),
    min_price: int | None = Query(None, ge=0),
    max_price: int | None = Query(None, ge=0),
    gender: GenderPreference | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> dict:
    """Public search for active PG listings with filtering, pagination, and caching."""
    gender_val = gender.value if gender else "none"
    area_norm = (area or "").strip().lower()
    cache_key = f"pg:search:{area_norm}:{min_price}:{max_price}:{gender_val}:{page}:{page_size}"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return cached

    service = PGService(db)
    items, total = await service.search(
        area=area,
        min_price=min_price,
        max_price=max_price,
        gender_preference=gender,
        page=page,
        page_size=page_size,
    )
    pages = math.ceil(total / page_size) if total > 0 else 1
    payload = {
        "items": [item.model_dump(mode="json") for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": pages,
    }
    await cache_set(cache_key, payload, ttl_seconds=PG_LIST_TTL)
    response.headers["X-Cache"] = "MISS"
    return payload


@router.post("", response_model=PGListingRead, status_code=status.HTTP_201_CREATED)
async def create_pg(
    listing_data: PGListingCreate,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PGListingRead:
    """Create a new PG listing (Owners and Admins only)."""
    service = PGService(db)
    return await service.create_listing(current_user, listing_data)


@router.get("/saved", response_model=list[PGListingRead])
async def get_my_saved_pgs(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PGListingRead]:
    """Retrieve saved PGs for the current user."""
    service = PGService(db)
    return await service.get_saved_pgs(current_user)


@router.get("/interests/all", response_model=list[PublicPGInterestRead])
async def get_all_pg_interests(
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PublicPGInterestRead]:
    """Retrieve all seekers publicly interested in PGs across Gurgaon (cached)."""
    cache_key = "pg:interests:all"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return [PublicPGInterestRead.model_validate(x) for x in cached]

    service = PGService(db)
    items = await service.get_public_interests()
    await cache_set(cache_key, [x.model_dump(mode="json") for x in items], ttl_seconds=PG_INTERESTS_TTL)
    response.headers["X-Cache"] = "MISS"
    return items


@router.get("/{listing_id}", response_model=PGListingRead)
async def get_pg_detail(
    listing_id: uuid.UUID,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PGListingRead:
    """Retrieve detailed information for a specific PG (cached)."""
    cache_key = f"pg:detail:{listing_id}"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return PGListingRead.model_validate(cached)

    service = PGService(db)
    item = await service.get_by_id_serialized(listing_id)
    await cache_set(cache_key, item.model_dump(mode="json"), ttl_seconds=PG_DETAIL_TTL)
    response.headers["X-Cache"] = "MISS"
    return item


@router.get("/{listing_id}/interests", response_model=list[PublicPGInterestRead])
async def get_pg_interests(
    listing_id: uuid.UUID,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PublicPGInterestRead]:
    """List seekers currently interested in this specific PG (cached)."""
    cache_key = f"pg:interests:{listing_id}"
    cached = await cache_get(cache_key)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return [PublicPGInterestRead.model_validate(x) for x in cached]

    service = PGService(db)
    items = await service.get_public_interests(listing_id=listing_id)
    await cache_set(cache_key, [x.model_dump(mode="json") for x in items], ttl_seconds=PG_INTERESTS_TTL)
    response.headers["X-Cache"] = "MISS"
    return items


@router.patch("/{listing_id}", response_model=PGListingRead)
async def update_pg(
    listing_id: uuid.UUID,
    update_data: PGListingUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PGListingRead:
    """Update a PG listing (Owner or Admin)."""
    service = PGService(db)
    return await service.update_listing(listing_id, current_user, update_data)


@router.post("/{listing_id}/save")
@router.delete("/{listing_id}/save")
async def toggle_save_pg(
    listing_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Toggle bookmark/saved state for a PG."""
    service = PGService(db)
    is_saved = await service.save_pg(current_user, listing_id)
    return {"saved": is_saved, "listing_id": str(listing_id), "message": "Saved state updated"}


@router.post("/{listing_id}/interest", response_model=InterestRead)
async def express_interest(
    listing_id: uuid.UUID,
    interest_data: InterestCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> InterestRead:
    """Express interest or book a visit for a PG."""
    service = PGService(db)
    return await service.express_interest(
        current_user,
        listing_id,
        message=interest_data.message,
        sharing_type=interest_data.sharing_type,
        move_in_date=interest_data.move_in_date,
        is_public_seeker=interest_data.is_public_seeker,
    )


@router.delete("/{listing_id}/interest")
async def remove_interest(
    listing_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Remove current user's interest from a PG."""
    service = PGService(db)
    removed = await service.remove_interest(current_user, listing_id)
    return {"removed": removed, "listing_id": str(listing_id)}
