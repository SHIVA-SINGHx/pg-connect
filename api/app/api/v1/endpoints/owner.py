"""
PGConnect API — Owner Portal endpoints.
"""

import uuid
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.auth import require_role
from app.db.session import get_db
from app.models.interactions import Interest, NotificationType
from app.models.listing import (
    ListingPromotion,
    PGListing,
    PGListingAmenity,
    PromotionStatus,
    PromotionType,
)
from app.models.user import User, UserRole
from app.schemas.interaction import InquiryStatusUpdate, OwnerInquiryRead
from app.schemas.listing import PGListingCreate, PGListingRead, PGListingUpdate
from app.services.notification_service import NotificationService
from app.services.pg_service import PGService, serialize_listing

router = APIRouter()


@router.get("/listings", response_model=list[PGListingRead])
async def get_owner_listings(
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PGListingRead]:
    """Retrieve all listings owned by current PG owner."""
    stmt = (
        select(PGListing)
        .where(PGListing.owner_id == current_user.id)
        .options(
            selectinload(PGListing.owner),
            selectinload(PGListing.media),
            selectinload(PGListing.room_types),
            selectinload(PGListing.listing_amenities).selectinload(PGListingAmenity.amenity),
        )
        .order_by(PGListing.created_at.desc())
    )
    items = list((await db.execute(stmt)).scalars().all())
    service = PGService(db)
    counts = await service._interest_counts([i.id for i in items])
    return [serialize_listing(i, interested_count=counts.get(i.id, 0)) for i in items]


@router.post("/listings", response_model=PGListingRead, status_code=status.HTTP_201_CREATED)
async def create_owner_listing(
    listing_data: PGListingCreate,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PGListingRead:
    """Create a new PG listing owned by current PG owner."""
    service = PGService(db)
    return await service.create_listing(current_user, listing_data)


@router.put("/listings/{listing_id}", response_model=PGListingRead)
@router.patch("/listings/{listing_id}", response_model=PGListingRead)
async def update_owner_listing(
    listing_id: uuid.UUID,
    update_data: PGListingUpdate,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PGListingRead:
    """Update an owned PG listing."""
    service = PGService(db)
    return await service.update_listing(listing_id, current_user, update_data)


@router.delete("/listings/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_owner_listing(
    listing_id: uuid.UUID,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete an owned PG listing."""
    service = PGService(db)
    await service.delete_listing(listing_id, current_user)


@router.get("/leads", response_model=list[OwnerInquiryRead])
@router.get("/inquiries", response_model=list[OwnerInquiryRead])
async def get_owner_leads(
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
    listing_id: uuid.UUID | None = Query(None),
) -> list[OwnerInquiryRead]:
    """Retrieve enriched prospective tenant inquiries for owner's properties."""
    stmt = (
        select(Interest, User, PGListing)
        .join(User, Interest.user_id == User.id)
        .join(PGListing, Interest.listing_id == PGListing.id)
        .where(PGListing.owner_id == current_user.id)
    )
    if listing_id is not None:
        stmt = stmt.where(PGListing.id == listing_id)
    stmt = stmt.order_by(Interest.created_at.desc())

    rows = (await db.execute(stmt)).all()
    return [
        OwnerInquiryRead(
            id=interest.id,
            pg_id=listing.id,
            pg_name=listing.name,
            seeker_id=seeker.id,
            seeker_name=seeker.name,
            seeker_phone=seeker.phone,
            seeker_email=seeker.email,
            sharing_type=interest.sharing_type or "Twin Sharing",
            move_in_date=interest.move_in_date or "Immediate",
            message=interest.message or f"Interested in {listing.name}",
            status=interest.status,
            created_at=interest.created_at,
        )
        for interest, seeker, listing in rows
    ]


@router.patch("/inquiries/{inquiry_id}", response_model=OwnerInquiryRead)
async def update_inquiry_status(
    inquiry_id: uuid.UUID,
    update_data: InquiryStatusUpdate,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> OwnerInquiryRead:
    """Update status of a user inquiry (ACCEPT, VISIT_SCHEDULED, DECLINED, etc.) and notify seeker."""
    stmt = (
        select(Interest, User, PGListing)
        .join(User, Interest.user_id == User.id)
        .join(PGListing, Interest.listing_id == PGListing.id)
        .where(Interest.id == inquiry_id, PGListing.owner_id == current_user.id)
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inquiry not found")

    interest, seeker, listing = row
    interest.status = update_data.status
    await db.commit()
    await db.refresh(interest)

    notif_service = NotificationService(db)
    await notif_service.create_notification(
        user_id=seeker.id,
        type=NotificationType.INTEREST_RECEIVED,
        title=f"Inquiry Update: {listing.name}",
        body=f"{current_user.name} updated your inquiry status to {interest.status.value.replace('_', ' ')}.",
        resource_type="interest",
        resource_id=str(interest.id),
    )

    return OwnerInquiryRead(
        id=interest.id,
        pg_id=listing.id,
        pg_name=listing.name,
        seeker_id=seeker.id,
        seeker_name=seeker.name,
        seeker_phone=seeker.phone,
        seeker_email=seeker.email,
        sharing_type=interest.sharing_type or "Twin Sharing",
        move_in_date=interest.move_in_date or "Immediate",
        message=interest.message or f"Interested in {listing.name}",
        status=interest.status,
        created_at=interest.created_at,
    )


@router.post("/listings/{listing_id}/promote")
async def request_promotion(
    listing_id: uuid.UUID,
    promotion_type: PromotionType,
    current_user: Annotated[User, Depends(require_role(UserRole.PG_OWNER, UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Request featured promotion for an active PG listing."""
    stmt = select(PGListing).where(PGListing.id == listing_id, PGListing.owner_id == current_user.id)
    listing = (await db.execute(stmt)).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    promo = ListingPromotion(
        listing_id=listing_id,
        promotion_type=promotion_type,
        status=PromotionStatus.ACTIVE,
    )
    db.add(promo)
    await db.commit()
    await db.refresh(promo)
    return {"status": "success", "promotion_id": str(promo.id), "type": promo.promotion_type.value}
