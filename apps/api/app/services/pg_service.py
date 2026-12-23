"""
PGConnect API — PG Listing business logic service.
"""

import re
import uuid
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.core.cache import cache_delete, cache_invalidate
from app.models.listing import (
    Amenity,
    AvailabilityStatus,
    GenderPreference,
    ListingStatus,
    PGListing,
    PGListingAmenity,
    PGMedia,
    RoomType,
)
from app.models.interactions import Interest, InterestStatus, NotificationType, SavedPG
from app.models.roommate import RoommateProfile
from app.models.user import User, UserRole
from app.schemas.interaction import PublicPGInterestRead
from app.schemas.listing import PGListingCreate, PGListingRead, PGListingUpdate
from app.services.notification_service import NotificationService


def slugify(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text.lower()).strip()
    return re.sub(r"[-\s]+", "-", text)


def serialize_listing(listing: PGListing, interested_count: int = 0) -> PGListingRead:
    amenity_names: list[str] = []
    for link in getattr(listing, "listing_amenities", []) or []:
        if getattr(link, "amenity", None):
            amenity_names.append(link.amenity.name)

    owner = getattr(listing, "owner", None)
    return PGListingRead(
        id=listing.id,
        slug=listing.slug,
        owner_id=listing.owner_id,
        owner_name=owner.name if owner else None,
        owner_phone=owner.phone if owner else None,
        name=listing.name,
        description=listing.description,
        area=listing.area,
        address=listing.address,
        latitude=listing.latitude,
        longitude=listing.longitude,
        price_from=listing.price_from,
        price_to=listing.price_to,
        security_deposit=listing.security_deposit,
        gender_preference=listing.gender_preference,
        house_rules=listing.house_rules,
        available_from=listing.available_from,
        availability_status=listing.availability_status,
        status=listing.status,
        is_verified=listing.is_verified,
        created_at=listing.created_at,
        updated_at=listing.updated_at,
        media=list(listing.media or []),
        room_types=list(listing.room_types or []),
        amenities=amenity_names,
        interested_count=interested_count,
    )


class PGService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _interest_counts(self, listing_ids: list[uuid.UUID]) -> dict[uuid.UUID, int]:
        if not listing_ids:
            return {}
        stmt = (
            select(Interest.listing_id, func.count(Interest.id))
            .where(Interest.listing_id.in_(listing_ids), Interest.is_public_seeker == True)
            .group_by(Interest.listing_id)
        )
        rows = (await self.db.execute(stmt)).all()
        return {row[0]: int(row[1]) for row in rows}

    async def create_listing(self, owner: User, data: PGListingCreate) -> PGListingRead:
        base_slug = slugify(f"{data.name}-{data.area}")
        slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"

        listing = PGListing(
            owner_id=owner.id,
            name=data.name,
            slug=slug,
            description=data.description,
            area=data.area,
            address=data.address,
            latitude=data.latitude,
            longitude=data.longitude,
            price_from=data.price_from,
            price_to=data.price_to,
            security_deposit=data.security_deposit,
            gender_preference=data.gender_preference,
            house_rules=data.house_rules,
            available_from=data.available_from,
            status=ListingStatus.ACTIVE,
            is_verified=True,
        )
        self.db.add(listing)
        await self.db.flush()

        for rt in data.room_types:
            room_type = RoomType(
                listing_id=listing.id,
                sharing_type=rt.sharing_type,
                price_per_month=rt.price_per_month,
                total_beds=rt.total_beds,
                available_beds=rt.available_beds,
            )
            self.db.add(room_type)

        for m in data.media:
            media = PGMedia(
                listing_id=listing.id,
                media_type=m.media_type,
                storage_path=m.storage_path,
                sort_order=m.sort_order,
            )
            self.db.add(media)

        matched_amenity_ids = set(data.amenity_ids)
        if data.amenities:
            all_amenities = (await self.db.execute(select(Amenity))).scalars().all()
            for req_name in data.amenities:
                req_low = req_name.lower().strip()
                for am in all_amenities:
                    if req_low in am.name.lower() or req_low in am.slug.lower():
                        matched_amenity_ids.add(am.id)

        for amenity_id in matched_amenity_ids:
            self.db.add(PGListingAmenity(listing_id=listing.id, amenity_id=amenity_id))

        await self.db.commit()
        await cache_invalidate("pg:search:*")
        return await self.get_by_id_serialized(listing.id)

    async def get_by_id(self, listing_id: uuid.UUID) -> PGListing:
        stmt = (
            select(PGListing)
            .options(
                selectinload(PGListing.owner),
                selectinload(PGListing.media),
                selectinload(PGListing.room_types),
                selectinload(PGListing.listing_amenities).selectinload(PGListingAmenity.amenity),
            )
            .where(PGListing.id == listing_id)
        )
        listing = (await self.db.execute(stmt)).scalar_one_or_none()
        if not listing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="PG listing not found")
        return listing

    async def get_by_id_serialized(self, listing_id: uuid.UUID) -> PGListingRead:
        listing = await self.get_by_id(listing_id)
        counts = await self._interest_counts([listing.id])
        return serialize_listing(listing, interested_count=counts.get(listing.id, 0))

    async def search(
        self,
        area: str | None = None,
        min_price: int | None = None,
        max_price: int | None = None,
        gender_preference: GenderPreference | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[PGListingRead], int]:
        query = select(PGListing).where(
            PGListing.status == ListingStatus.ACTIVE,
            PGListing.availability_status != AvailabilityStatus.FULL,
        )

        if area:
            query = query.where(PGListing.area.ilike(f"%{area}%"))
        if min_price is not None:
            query = query.where(PGListing.price_from >= min_price)
        if max_price is not None:
            query = query.where(PGListing.price_from <= max_price)
        if gender_preference and gender_preference != GenderPreference.ANY:
            query = query.where(
                (PGListing.gender_preference == gender_preference)
                | (PGListing.gender_preference == GenderPreference.ANY)
            )

        count_stmt = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_stmt)).scalar() or 0

        paginated_stmt = (
            query.options(
                selectinload(PGListing.owner),
                selectinload(PGListing.media),
                selectinload(PGListing.room_types),
                selectinload(PGListing.listing_amenities).selectinload(PGListingAmenity.amenity),
            )
            .order_by(PGListing.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list((await self.db.execute(paginated_stmt)).scalars().all())
        counts = await self._interest_counts([item.id for item in items])
        return [serialize_listing(item, interested_count=counts.get(item.id, 0)) for item in items], total

    async def update_listing(
        self, listing_id: uuid.UUID, owner: User, update_data: PGListingUpdate
    ) -> PGListingRead:
        listing = await self.get_by_id(listing_id)
        if listing.owner_id != owner.id and owner.role != UserRole.ADMIN:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to edit listing")

        data = update_data.model_dump(exclude_unset=True)
        for key, value in data.items():
            setattr(listing, key, value)

        await self.db.commit()
        await cache_delete(f"pg:detail:{listing.id}")
        await cache_invalidate("pg:search:*")
        return await self.get_by_id_serialized(listing.id)

    async def delete_listing(self, listing_id: uuid.UUID, owner: User) -> None:
        listing = await self.get_by_id(listing_id)
        if listing.owner_id != owner.id and owner.role != UserRole.ADMIN:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete listing")
        await self.db.delete(listing)
        await self.db.commit()
        await cache_delete(f"pg:detail:{listing_id}", f"pg:interests:{listing_id}", "pg:interests:all")
        await cache_invalidate("pg:search:*")

    async def save_pg(self, user: User, listing_id: uuid.UUID) -> bool:
        stmt = select(SavedPG).where(SavedPG.user_id == user.id, SavedPG.listing_id == listing_id)
        existing = (await self.db.execute(stmt)).scalar_one_or_none()
        if existing:
            await self.db.delete(existing)
            await self.db.commit()
            return False
        saved = SavedPG(user_id=user.id, listing_id=listing_id)
        self.db.add(saved)
        await self.db.commit()
        return True

    async def get_saved_pgs(self, user: User) -> list[PGListingRead]:
        stmt = (
            select(PGListing)
            .join(SavedPG, PGListing.id == SavedPG.listing_id)
            .where(SavedPG.user_id == user.id)
            .options(
                selectinload(PGListing.owner),
                selectinload(PGListing.media),
                selectinload(PGListing.room_types),
                selectinload(PGListing.listing_amenities).selectinload(PGListingAmenity.amenity),
            )
        )
        items = list((await self.db.execute(stmt)).scalars().all())
        counts = await self._interest_counts([i.id for i in items])
        return [serialize_listing(i, interested_count=counts.get(i.id, 0)) for i in items]

    async def express_interest(
        self,
        user: User,
        listing_id: uuid.UUID,
        message: str | None = None,
        sharing_type: str | None = None,
        move_in_date: str | None = None,
        is_public_seeker: bool = True,
    ) -> Interest:
        listing = await self.get_by_id(listing_id)
        stmt = select(Interest).where(Interest.user_id == user.id, Interest.listing_id == listing_id)
        existing = (await self.db.execute(stmt)).scalar_one_or_none()
        if existing:
            if message is not None:
                existing.message = message
            if sharing_type is not None:
                existing.sharing_type = sharing_type
            if move_in_date is not None:
                existing.move_in_date = move_in_date
            existing.is_public_seeker = is_public_seeker
            await self.db.commit()
            await self.db.refresh(existing)
            await cache_delete(f"pg:detail:{listing_id}", f"pg:interests:{listing_id}", "pg:interests:all")
            await cache_invalidate("pg:search:*")
            return existing

        interest = Interest(
            user_id=user.id,
            listing_id=listing_id,
            message=message or f"Interested in {listing.name}",
            sharing_type=sharing_type or "Twin Sharing",
            move_in_date=move_in_date or "Immediate",
            is_public_seeker=is_public_seeker,
            status=InterestStatus.PENDING,
        )
        self.db.add(interest)
        await self.db.commit()
        await self.db.refresh(interest)
        await cache_delete(f"pg:detail:{listing_id}", f"pg:interests:{listing_id}", "pg:interests:all")
        await cache_invalidate("pg:search:*")

        notif_service = NotificationService(self.db)
        await notif_service.create_notification(
            user_id=listing.owner_id,
            type=NotificationType.INTEREST_RECEIVED,
            title=f"New Inquiry for {listing.name}",
            body=f"{user.name} ({interest.sharing_type}) sent an inquiry: {interest.message}",
            resource_type="interest",
            resource_id=str(interest.id),
        )
        return interest

    async def remove_interest(self, user: User, listing_id: uuid.UUID) -> bool:
        stmt = select(Interest).where(Interest.user_id == user.id, Interest.listing_id == listing_id)
        existing = (await self.db.execute(stmt)).scalar_one_or_none()
        if not existing:
            return False
        await self.db.delete(existing)
        await self.db.commit()
        await cache_delete(f"pg:detail:{listing_id}", f"pg:interests:{listing_id}", "pg:interests:all")
        await cache_invalidate("pg:search:*")
        return True

    async def get_public_interests(self, listing_id: uuid.UUID | None = None) -> list[PublicPGInterestRead]:
        stmt = (
            select(Interest, User, PGListing, RoommateProfile)
            .join(User, Interest.user_id == User.id)
            .join(PGListing, Interest.listing_id == PGListing.id)
            .outerjoin(RoommateProfile, RoommateProfile.user_id == User.id)
            .where(Interest.is_public_seeker == True, User.role == UserRole.USER)
        )
        if listing_id is not None:
            stmt = stmt.where(Interest.listing_id == listing_id)
        stmt = stmt.order_by(Interest.created_at.desc())

        rows = (await self.db.execute(stmt)).all()
        results: list[PublicPGInterestRead] = []
        for interest, u, listing, prof in rows:
            results.append(
                PublicPGInterestRead(
                    id=interest.id,
                    listing_id=listing.id,
                    listing_name=listing.name,
                    listing_area=listing.area,
                    user_id=u.id,
                    user_name=u.name,
                    profession=(prof.occupation.value.replace("_", " ").title() if prof and prof.occupation else "PG Seeker"),
                    company=(prof.company_or_college if prof and prof.company_or_college else "Gurgaon NCR"),
                    budget=(prof.budget_max if prof and prof.budget_max else listing.price_from),
                    move_in_date=interest.move_in_date or "Immediate",
                    diet=(prof.food_preference.value.replace("_", " ").title() if prof else "Flexible"),
                    vibe=(prof.sleep_schedule.value.replace("_", " ").title() if prof else "Verified Seeker"),
                    note=interest.message or f"Interested in {listing.name}",
                    sharing_type=interest.sharing_type,
                    status=interest.status,
                    created_at=interest.created_at,
                )
            )
        return results
