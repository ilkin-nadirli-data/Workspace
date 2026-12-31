import json
import math
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

import models
import schemas
from auth import get_current_user, log_admin_action
from cache import invalidate_events_cache, public_cache
from database import get_db

router = APIRouter(prefix="/api/events", tags=["Events"])


def serialize_event(
    event: models.Event, message: Optional[str] = None
) -> schemas.EventResponse:
    creator_obj = getattr(event, "creator", None)
    submitter = (
        schemas.EventSubmitterBrief.model_validate(creator_obj)
        if creator_obj is not None
        else None
    )
    return schemas.EventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        category=event.category,
        required_skills=event.required_skills,
        date=event.date,
        start_time=event.start_time,
        end_time=event.end_time,
        format=event.format,
        location=event.location,
        registration_deadline=event.registration_deadline,
        organizer=event.organizer,
        button_text=event.button_text or "İştirak et",
        status=event.status or "approved",
        image_url=event.image_url,
        max_participants=event.max_participants,
        created_by_id=event.created_by_id,
        submitter=submitter,
        created_at=event.created_at,
        registrations_count=len(event.registrations) if event.registrations else 0,
        message=message,
    )


@router.get("", response_model=schemas.PaginatedEventsResponse)
def list_events(
    search: Optional[str] = Query(
        default=None, description="Tədbirin adı, mövzusu və ya bacarıqlar üzrə axtarış"
    ),
    category: Optional[str] = Query(
        default=None, description="Kateqoriya üzrə filtr"
    ),
    event_format: Optional[str] = Query(
        default=None,
        alias="format",
        description="Keçirilmə formatı üzrə filtr (Əyani, Onlayn, Hibrid)",
    ),
    date_window: Optional[str] = Query(
        default=None,
        description="Tarix pəncərəsi (today, week, month, all)",
    ),
    sort: Optional[str] = Query(
        default="date_asc",
        description="Sıralama (date_asc, newest, title_asc)",
    ),
    page: int = Query(default=1, ge=1, description="Səhifə nömrəsi"),
    page_size: int = Query(
        default=12, ge=1, le=50, description="Səhifə ölçüsü (maksimum 50)"
    ),
    db: Session = Depends(get_db),
):
    cache_key = (
        f"events:{(search or '').strip().lower()}|"
        f"{(category or '').strip().lower()}|"
        f"{(event_format or '').strip().lower()}|"
        f"{(date_window or 'all').strip().lower()}|"
        f"{(sort or 'date_asc').strip().lower()}|"
        f"{page}|{page_size}"
    )
    cached = public_cache.get(cache_key)
    if cached is not None:
        return cached

    # Strictly return ONLY admin-approved events on the public endpoint
    query = db.query(models.Event).filter(models.Event.status == "approved")

    if category and category.strip().lower() not in {
        "all",
        "hamısı",
        "bütün kateqoriyalar",
    }:
        clean_cat = category.strip().lower()
        query = query.filter(func.lower(models.Event.category) == clean_cat)

    if event_format and event_format.strip().lower() not in {"all", "hamısı"}:
        clean_fmt = event_format.strip().lower()
        query = query.filter(func.lower(models.Event.format) == clean_fmt)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Event.title.ilike(pattern),
                models.Event.description.ilike(pattern),
                models.Event.location.ilike(pattern),
                models.Event.required_skills.ilike(pattern),
            )
        )

    if date_window:
        win = date_window.strip().lower()
        today = datetime.now(timezone.utc).date()
        if win in {"today", "bu gün"}:
            today_iso = today.isoformat()
            query = query.filter(models.Event.date.like(f"{today_iso}%"))
        elif win in {"week", "bu həftə"}:
            today_iso = today.isoformat()
            week_iso = (today + timedelta(days=7)).isoformat()
            query = query.filter(
                models.Event.date >= today_iso,
                models.Event.date <= f"{week_iso}\uffff",
            )
        elif win in {"month", "bu ay"}:
            month_prefix = f"{today.year:04d}-{today.month:02d}"
            query = query.filter(models.Event.date.like(f"{month_prefix}%"))

    total = query.order_by(None).count()
    total_pages = max(1, math.ceil(total / page_size)) if total else 1

    sort_key = (sort or "date_asc").strip().lower()
    if sort_key == "newest":
        ordered = query.order_by(models.Event.created_at.desc(), models.Event.id.desc())
    elif sort_key == "title_asc":
        ordered = query.order_by(
            func.lower(models.Event.title).asc(), models.Event.id.asc()
        )
    else:
        ordered = query.order_by(models.Event.date.asc(), models.Event.id.asc())

    events = (
        ordered.options(selectinload(models.Event.registrations))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    result = schemas.PaginatedEventsResponse(
        items=[serialize_event(ev) for ev in events],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
    public_cache.set(cache_key, result, ttl=45.0)
    return result


@router.get("/me", response_model=List[schemas.UserRegisteredEventItem])
def list_my_registered_events(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    regs = (
        db.query(models.EventRegistration)
        .options(
            selectinload(models.EventRegistration.event).selectinload(
                models.Event.registrations
            )
        )
        .filter(models.EventRegistration.user_id == current_user.id)
        .order_by(
            models.EventRegistration.created_at.desc(),
            models.EventRegistration.id.desc(),
        )
        .all()
    )
    return [
        schemas.UserRegisteredEventItem(
            registration_id=reg.id,
            registered_at=reg.created_at,
            event=serialize_event(reg.event),
        )
        for reg in regs
        if reg.event is not None
    ]


@router.get("/proposals/me", response_model=List[schemas.EventResponse])
def list_my_event_proposals(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Return all event proposals submitted by the current user (pending, approved, rejected)."""
    proposals = (
        db.query(models.Event)
        .options(
            joinedload(models.Event.creator),
            selectinload(models.Event.registrations),
        )
        .filter(models.Event.created_by_id == current_user.id)
        .order_by(models.Event.created_at.desc(), models.Event.id.desc())
        .all()
    )
    return [serialize_event(ev) for ev in proposals]


@router.get("/{event_id}", response_model=schemas.EventResponse)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = (
        db.query(models.Event)
        .options(selectinload(models.Event.registrations))
        .filter(
            models.Event.id == event_id,
            models.Event.status == "approved",
        )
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
    is_admin_user = bool(
        current_user.is_admin and current_user.role in {"admin", "superadmin"}
    )
    assigned_status = "approved" if is_admin_user else "pending"
    response_msg = (
        "Tədbir uğurla dərc olundu."
        if is_admin_user
        else "Tədbir təklifiniz admin təsdiqinə göndərildi."
    )

    new_event = models.Event(
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        required_skills=json.dumps(payload.required_skills, ensure_ascii=False),
        date=payload.date.strip(),
        start_time=payload.start_time.strip() if payload.start_time else None,
        end_time=payload.end_time.strip() if payload.end_time else None,
        format=payload.format.strip() if payload.format else "Əyani",
        location=payload.location.strip(),
        registration_deadline=(
            payload.registration_deadline.strip()
            if payload.registration_deadline
            else None
        ),
        organizer=payload.organizer.strip(),
        button_text=payload.button_text.strip() if payload.button_text else "İştirak et",
        status=assigned_status,
        image_url=payload.image_url.strip() if payload.image_url else None,
        max_participants=payload.max_participants,
        created_by_id=current_user.id,
    )
    db.add(new_event)
    db.flush()

    if is_admin_user:
        log_admin_action(
            db=db,
            admin_user=current_user,
            action="EVENT_CREATE",
            target_type="event",
            target_id=str(new_event.id),
            details=f"Yeni tədbir birbaşa dərc edildi: '{new_event.title}' ({new_event.date})",
        )

    try:
        db.commit()
        db.refresh(new_event)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tədbir yaradılarkən verilənlər bazası ziddiyyəti baş verdi.",
        )

    if is_admin_user:
        invalidate_events_cache()

    new_event.creator = current_user
    return serialize_event(new_event, message=response_msg)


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

    if event.status != "approved":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu tədbir üzrə müraciətlərin qəbulu dayandırılıb və ya tədbir hələ təsdiqlənməyib.",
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
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu tədbir üçün qeydiyyatınız sistemdə mövcuddur. Yenidən müraciət etməyə ehtiyac yoxdur.",
        )

    if event.max_participants is not None:
        current_count = (
            db.query(models.EventRegistration)
            .filter(models.EventRegistration.event_id == event_id)
            .count()
        )
        if current_count >= event.max_participants:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Bu tədbir üzrə müraciətlərin qəbulu dayandırılıb.",
            )

    registration = models.EventRegistration(
        user_id=current_user.id,
        event_id=event_id,
    )
    db.add(registration)
    try:
        db.commit()
        db.refresh(registration)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu tədbir üçün qeydiyyatınız sistemdə mövcuddur. Yenidən müraciət etməyə ehtiyac yoxdur.",
        )

    invalidate_events_cache()
    return schemas.EventRegistrationResponse(
        message="Tədbirdə iştirak üçün müraciətiniz qəbul edildi.",
        event_id=event_id,
        user_id=current_user.id,
        created_at=registration.created_at,
    )


@router.delete("/{event_id}/register")
def cancel_event_registration(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    reg = (
        db.query(models.EventRegistration)
        .filter(
            models.EventRegistration.user_id == current_user.id,
            models.EventRegistration.event_id == event_id,
        )
        .first()
    )
    if not reg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bu tədbir üzrə aktiv qeydiyyatınız tapılmadı.",
        )

    db.delete(reg)
    db.commit()
    invalidate_events_cache()
    return {
        "message": "Tədbir qeydiyyatınız ləğv edildi.",
        "event_id": event_id,
    }
