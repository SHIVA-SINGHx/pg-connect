"""
PGConnect API — Notification persistence and Redis job dispatch service.
"""

import uuid
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from app.core.cache import cache_delete
from app.core.config import get_settings
from app.models.interactions import (
    DeliveryChannel,
    DeliveryStatus,
    Notification,
    NotificationDelivery,
    NotificationType,
)

logger = structlog.get_logger(__name__)


class NotificationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_notification( 
        self,
        user_id: uuid.UUID,
        type: NotificationType,
        title: str,
        body: str,
        resource_type: str | None = None,
        resource_id: str | None = None,
    ) -> Notification:
        notif = Notification(
            user_id=user_id,
            type=type,
            title=title,
            body=body,
            resource_type=resource_type,
            resource_id=resource_id,
        )
        self.db.add(notif)
        await self.db.flush()

        # In-app delivery record
        delivery_in_app = NotificationDelivery(
            notification_id=notif.id,
            channel=DeliveryChannel.IN_APP,
            status=DeliveryStatus.SENT,
        )
        self.db.add(delivery_in_app)

        # Email delivery record
        delivery_email = NotificationDelivery(
            notification_id=notif.id,
            channel=DeliveryChannel.EMAIL,
            status=DeliveryStatus.PENDING,
        )
        self.db.add(delivery_email)

        await self.db.commit()
        await self.db.refresh(notif)
        await cache_delete(f"notif:unread:{user_id}")
        logger.info("notification_created", user_id=str(user_id), notif_id=str(notif.id), type=type.value)
        return notif

    async def get_user_notifications(self, user_id: uuid.UUID, limit: int = 50) -> list[Notification]:
        stmt = (
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        return list((await self.db.execute(stmt)).scalars().all())

    async def get_unread_count(self, user_id: uuid.UUID) -> int:
        stmt = select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.read_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalar() or 0

    async def mark_all_as_read(self, user_id: uuid.UUID) -> None:
        stmt = (
            update(Notification)
            .where(Notification.user_id == user_id, Notification.read_at.is_(None))
            .values(read_at=func.now())
        )
        await self.db.execute(stmt)
        await self.db.commit()
        await cache_delete(f"notif:unread:{user_id}")

    async def mark_single_as_read(self, notification_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        stmt = (
            update(Notification)
            .where(Notification.id == notification_id, Notification.user_id == user_id)
            .values(read_at=func.now())
        )
        res = await self.db.execute(stmt)
        await self.db.commit()
        await cache_delete(f"notif:unread:{user_id}")
        return res.rowcount > 0
