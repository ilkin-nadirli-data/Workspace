from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

import models
import schemas
from auth import get_current_user
from database import get_db

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


def create_notification(
    db: Session,
    user_id: int,
    notif_type: str,
    title: str,
    message: str,
    link: Optional[str] = None,
) -> models.Notification:
    notif = models.Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        message=message,
        link=link,
        is_read=False,
    )
    db.add(notif)
    return notif


@router.get("", response_model=schemas.NotificationListResponse)
def list_my_notifications(
    limit: int = Query(default=40, ge=5, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    unread_count = (
        db.query(models.Notification)
        .filter(
            models.Notification.user_id == current_user.id,
            models.Notification.is_read.is_(False),
        )
        .count()
    )

    items = (
        db.query(models.Notification)
        .filter(models.Notification.user_id == current_user.id)
        .order_by(
            models.Notification.created_at.desc(),
            models.Notification.id.desc(),
        )
        .limit(limit)
        .all()
    )

    return schemas.NotificationListResponse(
        unread_count=unread_count,
        notifications=items,
    )


@router.patch("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    (
        db.query(models.Notification)
        .filter(
            models.Notification.user_id == current_user.id,
            models.Notification.is_read.is_(False),
        )
        .update({models.Notification.is_read: True}, synchronize_session=False)
    )
    db.commit()
    return {
        "message": "Bütün bildirişlər oxunmuş kimi işarələndi.",
        "unread_count": 0,
    }


@router.patch("/{notif_id}/read", response_model=schemas.NotificationResponse)
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    notif = (
        db.query(models.Notification)
        .filter(
            models.Notification.id == notif_id,
            models.Notification.user_id == current_user.id,
        )
        .first()
    )
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bildiriş tapılmadı.",
        )

    if not notif.is_read:
        notif.is_read = True
        db.commit()
        db.refresh(notif)

    return notif
