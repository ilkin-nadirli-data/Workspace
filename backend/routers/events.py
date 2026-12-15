from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, selectinload

import models
import schemas
from auth import get_current_user
from database import get_db

router = APIRouter(prefix="/api/events", tags=["Events"])


def serialize_event(event: models.Event) -> schemas.EventResponse:
    return schemas.EventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        category=event.category,
        date=event.date,
        location=event.location,
        organizer=event.organizer,
        image_url=event.image_url,
        created_at=event.created_at,
        registrations_count=len(event.registrations) if event.registrations else 0,
    )


@router.get("", response_model=List[schemas.EventResponse])
def list_events(
    search: Optional[str] = Query(
        default=None, description="Tədbirin adı və ya təsviri üzrə axtarış"
    ),
    category: Optional[str] = Query(
        default=None, description="Kateqoriya üzrə filtr"
    ),
    db: Session = Depends(get_db),
):
    query = db.query(models.Event).options(selectinload(models.Event.registrations))

    if category and category.strip().lower() not in {"all", "hamısı", "bütün kateqoriyalar"}:
        clean_cat = category.strip().lower()
        query = query.filter(func.lower(models.Event.category) == clean_cat)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Event.title.ilike(pattern),
                models.Event.description.ilike(pattern),
                models.Event.location.ilike(pattern),
            )
        )

    events = query.order_by(models.Event.created_at.desc(), models.Event.id.desc()).all()
    return [serialize_event(ev) for ev in events]


@router.get("/{event_id}", response_model=schemas.EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = (
        db.query(models.Event)
        .options(selectinload(models.Event.registrations))
        .filter(models.Event.id == event_id)
        .first()
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tədbir tapılmadı.",
        )
    return serialize_event(event)


@router.post(
    "",
    response_model=schemas.EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    new_event = models.Event(
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        date=payload.date.strip(),
        location=payload.location.strip(),
        organizer=payload.organizer.strip(),
        image_url=payload.image_url.strip() if payload.image_url else None,
    )
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    return serialize_event(new_event)


@router.post(
    "/{event_id}/register",
    response_model=schemas.EventRegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tədbir tapılmadı.",
        )

    existing = (
        db.query(models.EventRegistration)
        .filter(
            models.EventRegistration.user_id == current_user.id,
            models.EventRegistration.event_id == event_id,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bu tədbir üçün artıq qeydiyyatdan keçmisiniz.",
        )

    registration = models.EventRegistration(
        user_id=current_user.id,
        event_id=event_id,
    )
    db.add(registration)
    db.commit()
    db.refresh(registration)

    return schemas.EventRegistrationResponse(
        message="Tədbirdə iştirak üçün qeydiyyatınız qəbul edildi.",
        event_id=event_id,
        user_id=current_user.id,
        created_at=registration.created_at,
    )
