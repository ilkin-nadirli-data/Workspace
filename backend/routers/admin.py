import json
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

import models
import schemas
from admin_config import (
    get_configured_admin_map,
    normalize_admin_key,
    sync_all_configured_admins,
)
from auth import (
    get_current_admin,
    get_current_superadmin,
    get_password_hash,
    log_admin_action,
    verify_password,
)
from cache import (
    invalidate_all_public_cache,
    invalidate_events_cache,
    invalidate_skills_cache,
)
from clean_demo import clean_demo_data
from database import get_db
from routers.events import serialize_event
from routers.notifications import create_notification

router = APIRouter(prefix="/api/admin", tags=["Admin"])

AZ_MONTHS = {
    1: "Yan",
    2: "Fev",
    3: "Mar",
    4: "Apr",
    5: "May",
    6: "İyn",
    7: "İyl",
    8: "Avq",
    9: "Sen",
    10: "Okt",
    11: "Noy",
    12: "Dek",
}


def _to_utc_date_key(dt_val: Optional[datetime]) -> Optional[str]:
    if dt_val is None:
        return None
    if dt_val.tzinfo is None:
        return dt_val.date().isoformat()
    return dt_val.astimezone(timezone.utc).date().isoformat()


# ==============================================================================
# a) Analytics & Charts
# ==============================================================================


@router.get("/stats", response_model=schemas.AdminAnalyticsResponse)
@router.get("/analytics", response_model=schemas.AdminAnalyticsResponse)
def get_admin_analytics(
    days: int = Query(default=14, ge=7, le=90),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    student_users = (
        db.query(models.User).filter(models.User.is_admin.is_(False)).all()
    )
    all_skills = db.query(models.Skill).all()
    all_events = db.query(models.Event).all()
    all_registrations = db.query(models.EventRegistration).all()

    total_users = len(student_users)
    blocked_users = sum(1 for u in student_users if u.is_blocked)

    active_skills = sum(1 for s in all_skills if s.status == "active")
    closed_skills = sum(1 for s in all_skills if s.status == "closed")

    active_events = sum(
        1
        for ev in all_events
        if (ev.status or "approved") in {"approved", "active", "upcoming"}
    )
    pending_events = sum(1 for ev in all_events if ev.status == "pending")
    rejected_events = sum(1 for ev in all_events if ev.status == "rejected")
    closed_events = sum(1 for ev in all_events if ev.status == "closed")

    total_registrations = len(all_registrations)

    kpis = {
        "total_users": total_users,
        "active_users": total_users - blocked_users,
        "blocked_users": blocked_users,
        "active_skills": active_skills,
        "closed_skills": closed_skills,
        "total_skills": len(all_skills),
        "active_events": active_events,
        "pending_events": pending_events,
        "rejected_events": rejected_events,
        "closed_events": closed_events,
        "total_events": len(all_events),
        "total_registrations": total_registrations,
    }

    today_utc = datetime.now(timezone.utc).date()
    start_date = today_utc - timedelta(days=days - 1)

    buckets = {}
    for offset in range(days):
        d = start_date + timedelta(days=offset)
        key = d.isoformat()
        buckets[key] = {
            "date": key,
            "label": f"{d.day} {AZ_MONTHS.get(d.month, '')}",
            "users": 0,
            "skills": 0,
            "events": 0,
            "registrations": 0,
        }

    for u in student_users:
        k = _to_utc_date_key(u.created_at)
        if k in buckets:
            buckets[k]["users"] += 1

    for s in all_skills:
        k = _to_utc_date_key(s.created_at)
        if k in buckets:
            buckets[k]["skills"] += 1

    for ev in all_events:
        k = _to_utc_date_key(ev.created_at)
        if k in buckets:
            buckets[k]["events"] += 1

    for reg in all_registrations:
        k = _to_utc_date_key(reg.created_at)
        if k in buckets:
            buckets[k]["registrations"] += 1

    skill_cat_counts = Counter(s.category for s in all_skills if s.category)
    event_cat_counts = Counter(ev.category for ev in all_events if ev.category)

    return schemas.AdminAnalyticsResponse(
        kpis=kpis,
        timeseries=[
            schemas.AnalyticsTimeSeriesPoint(**point) for point in buckets.values()
        ],
        skill_categories=[
            schemas.CategoryCountItem(category=cat, count=cnt)
            for cat, cnt in skill_cat_counts.most_common(10)
        ],
        event_categories=[
            schemas.CategoryCountItem(category=cat, count=cnt)
            for cat, cnt in event_cat_counts.most_common(10)
        ],
    )


# ==============================================================================
# b) Content Management — Skills & Events
# ==============================================================================


@router.get("/skills", response_model=List[schemas.SkillResponse])
def admin_list_skills(
    search: Optional[str] = Query(default=None),
    skill_status: Optional[str] = Query(default="all", alias="status"),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    query = db.query(models.Skill).options(joinedload(models.Skill.owner))

    if skill_status and skill_status.strip().lower() not in {"all", "hamısı"}:
        query = query.filter(
            func.lower(models.Skill.status) == skill_status.strip().lower()
        )

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Skill.title.ilike(pattern),
                models.Skill.description.ilike(pattern),
                models.Skill.category.ilike(pattern),
                models.Skill.contact_info.ilike(pattern),
            )
        )

    return query.order_by(models.Skill.created_at.desc(), models.Skill.id.desc()).all()


@router.put("/skills/{skill_id}", response_model=schemas.SkillResponse)
def admin_update_skill(
    skill_id: int,
    payload: schemas.SkillUpdate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    skill = (
        db.query(models.Skill)
        .options(joinedload(models.Skill.owner))
        .filter(models.Skill.id == skill_id)
        .first()
    )
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Elan tapılmadı.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    changed_fields = list(update_data.keys())
    for field, value in update_data.items():
        if field == "required_skills" and value is not None:
            value = json.dumps(value, ensure_ascii=False)
        elif isinstance(value, str):
            value = value.strip()
        setattr(skill, field, value)

    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="SKILL_UPDATE",
        target_type="skill",
        target_id=str(skill.id),
        details=f"Bacarıq elanı redaktə edildi: '{skill.title}' ({', '.join(changed_fields)})",
    )

    if skill.user_id != current_admin.id:
        create_notification(
            db=db,
            user_id=skill.user_id,
            notif_type="admin_edit",
            title="Elanınızda dəyişiklik edildi",
            message=f"\"{skill.title}\" elanınızda administrator tərəfindən düzəliş edildi.",
            link="/profile?tab=skills",
        )

    try:
        db.commit()
        db.refresh(skill)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Elan yenilənərkən verilənlər bazası xətası baş verdi.",
        )
    invalidate_skills_cache()
    return skill


@router.patch("/skills/{skill_id}/status", response_model=schemas.SkillResponse)
def admin_toggle_skill_status(
    skill_id: int,
    payload: Optional[schemas.StatusTogglePayload] = None,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    skill = (
        db.query(models.Skill)
        .options(joinedload(models.Skill.owner))
        .filter(models.Skill.id == skill_id)
        .first()
    )
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Elan tapılmadı.",
        )

    prev_status = skill.status
    if payload and payload.status:
        next_status = payload.status
    else:
        next_status = "closed" if skill.status == "active" else "active"

    skill.status = next_status
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="SKILL_STATUS_TOGGLE",
        target_type="skill",
        target_id=str(skill.id),
        details=f"Bacarıq elanı statusu dəyişdirildi: '{skill.title}' ({prev_status} → {next_status})",
    )

    if skill.user_id != current_admin.id:
        status_title = (
            "Elanınız bağlandı"
            if next_status == "closed"
            else "Elanınız yenidən aktivləşdirildi"
        )
        status_msg = (
            f"\"{skill.title}\" elanınız administrator tərəfindən bağlandı."
            if next_status == "closed"
            else f"\"{skill.title}\" elanınız administrator tərəfindən yenidən aktiv edildi."
        )
        create_notification(
            db=db,
            user_id=skill.user_id,
            notif_type="admin_edit",
            title=status_title,
            message=status_msg,
            link="/profile?tab=skills",
        )

    db.commit()
    db.refresh(skill)
    invalidate_skills_cache()
    return skill


@router.delete("/skills/{skill_id}")
def admin_delete_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Elan tapılmadı.",
        )

    owner_id = skill.user_id
    title_snapshot = skill.title
    db.delete(skill)
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="SKILL_DELETE",
        target_type="skill",
        target_id=str(skill_id),
        details=f"Bacarıq elanı silindi: '{title_snapshot}'",
    )

    if owner_id != current_admin.id:
        create_notification(
            db=db,
            user_id=owner_id,
            notif_type="admin_edit",
            title="Elanınız silindi",
            message=f"\"{title_snapshot}\" elanınız administrator tərəfindən silindi.",
            link="/profile?tab=skills",
        )

    db.commit()
    invalidate_skills_cache()
    return {"message": "Elan uğurla silindi.", "id": skill_id}


@router.get("/events/pending", response_model=List[schemas.EventResponse])
def admin_list_pending_events(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    pending = (
        db.query(models.Event)
        .options(
            joinedload(models.Event.creator),
            selectinload(models.Event.registrations),
        )
        .filter(models.Event.status == "pending")
        .order_by(models.Event.created_at.desc(), models.Event.id.desc())
        .all()
    )
    return [serialize_event(ev) for ev in pending]


@router.patch("/events/{event_id}/review", response_model=schemas.EventResponse)
def admin_review_event_proposal(
    event_id: int,
    payload: schemas.EventReviewPayload,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    event = (
        db.query(models.Event)
        .options(
            joinedload(models.Event.creator),
            selectinload(models.Event.registrations),
        )
        .filter(models.Event.id == event_id)
        .first()
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tədbir təklifi tapılmadı.",
        )

    is_approve = payload.action == "approve"
    event.status = "approved" if is_approve else "rejected"

    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="EVENT_APPROVE" if is_approve else "EVENT_REJECT",
        target_type="event",
        target_id=str(event.id),
        details=(
            f"Tədbir təklifi {'təsdiqləndi' if is_approve else 'rədd edildi'}: "
            f"'{event.title}'"
        ),
    )

    if event.created_by_id and event.created_by_id != current_admin.id:
        create_notification(
            db=db,
            user_id=event.created_by_id,
            notif_type="event_update",
            title=(
                "Tədbir təklifiniz təsdiqləndi"
                if is_approve
                else "Tədbir təklifiniz rədd edildi"
            ),
            message=(
                f"\"{event.title}\" adlı tədbir təklifiniz təsdiqləndi və Tədbirlər bölməsində yayımlandı."
                if is_approve
                else f"\"{event.title}\" adlı tədbir təklifiniz admin tərəfindən rədd edildi."
            ),
            link="/profile?tab=events",
        )

    db.commit()
    db.refresh(event)
    invalidate_events_cache()
    return serialize_event(event)


@router.get("/events", response_model=List[schemas.EventResponse])
def admin_list_events(
    search: Optional[str] = Query(default=None),
    event_status: Optional[str] = Query(default="all", alias="status"),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    query = db.query(models.Event).options(
        joinedload(models.Event.creator),
        selectinload(models.Event.registrations),
    )

    if event_status and event_status.strip().lower() not in {"all", "hamısı"}:
        clean_st = event_status.strip().lower()
        if clean_st in {"active", "approved"}:
            query = query.filter(
                models.Event.status.in_(["approved", "active", "upcoming"])
            )
        else:
            query = query.filter(func.lower(models.Event.status) == clean_st)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Event.title.ilike(pattern),
                models.Event.description.ilike(pattern),
                models.Event.category.ilike(pattern),
                models.Event.organizer.ilike(pattern),
                models.Event.location.ilike(pattern),
            )
        )

    events = query.order_by(models.Event.created_at.desc(), models.Event.id.desc()).all()
    return [serialize_event(ev) for ev in events]


@router.post(
    "/events",
    response_model=schemas.EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    raw_status = payload.status or "approved"
    if raw_status in {"active", "upcoming"}:
        raw_status = "approved"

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
        status=raw_status,
        image_url=payload.image_url.strip() if payload.image_url else None,
        max_participants=payload.max_participants,
        created_by_id=current_admin.id,
    )
    db.add(new_event)
    db.flush()
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="EVENT_CREATE",
        target_type="event",
        target_id=str(new_event.id),
        details=f"Yeni tədbir yaradıldı: '{new_event.title}' ({new_event.date})",
    )
    db.commit()
    db.refresh(new_event)
    invalidate_events_cache()
    return serialize_event(new_event)


@router.put("/events/{event_id}", response_model=schemas.EventResponse)
def admin_update_event(
    event_id: int,
    payload: schemas.EventUpdate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    event = (
        db.query(models.Event)
        .options(
            joinedload(models.Event.creator),
            selectinload(models.Event.registrations),
        )
        .filter(models.Event.id == event_id)
        .first()
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tədbir tapılmadı.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    changed_fields = list(update_data.keys())
    for field, value in update_data.items():
        if field == "required_skills" and value is not None:
            value = json.dumps(value, ensure_ascii=False)
        elif isinstance(value, str):
            value = value.strip()
            if field == "status" and value in {"active", "upcoming"}:
                value = "approved"
        setattr(event, field, value)

    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="EVENT_UPDATE",
        target_type="event",
        target_id=str(event.id),
        details=f"Tədbir redaktə edildi: '{event.title}' ({', '.join(changed_fields)})",
    )

    for reg in event.registrations or []:
        if reg.user_id != current_admin.id:
            create_notification(
                db=db,
                user_id=reg.user_id,
                notif_type="event_update",
                title="Tədbir məlumatları yeniləndi",
                message=f"Qeydiyyatdan keçdiyiniz \"{event.title}\" tədbirinin detalları yeniləndi.",
                link="/profile?tab=events",
            )
    try:
        db.commit()
        db.refresh(event)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tədbir yenilənərkən verilənlər bazası xətası baş verdi.",
        )
    invalidate_events_cache()
    return serialize_event(event)


@router.patch("/events/{event_id}/status", response_model=schemas.EventResponse)
def admin_toggle_event_status(
    event_id: int,
    payload: Optional[schemas.StatusTogglePayload] = None,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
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

    prev_status = event.status or "approved"
    if payload and payload.status:
        next_status = "approved" if payload.status == "active" else payload.status
    else:
        next_status = (
            "approved" if prev_status in {"closed", "rejected", "pending"} else "closed"
        )

    event.status = next_status
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="EVENT_STATUS_TOGGLE",
        target_type="event",
        target_id=str(event.id),
        details=f"Tədbir statusu dəyişdirildi: '{event.title}' ({prev_status} → {next_status})",
    )
    db.commit()
    db.refresh(event)
    invalidate_events_cache()
    return serialize_event(event)


@router.delete("/events/{event_id}")
def admin_delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tədbir tapılmadı.",
        )

    title_snapshot = event.title
    db.delete(event)
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="EVENT_DELETE",
        target_type="event",
        target_id=str(event_id),
        details=f"Tədbir silindi: '{title_snapshot}'",
    )
    db.commit()
    invalidate_events_cache()
    return {"message": "Tədbir uğurla silindi.", "id": event_id}


# ==============================================================================
# c) User Management & Super Admin Exclusive Admin Management
# ==============================================================================


@router.get("/users", response_model=List[schemas.AdminUserItem])
def admin_list_users(
    search: Optional[str] = Query(default=None),
    user_status: Optional[str] = Query(default="all", alias="status"),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    query = (
        db.query(models.User)
        .options(
            selectinload(models.User.skills),
            selectinload(models.User.event_registrations),
        )
        .filter(models.User.is_admin.is_(False))
    )

    if user_status == "blocked":
        query = query.filter(models.User.is_blocked.is_(True))
    elif user_status == "active":
        query = query.filter(models.User.is_blocked.is_(False))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.User.full_name.ilike(pattern),
                models.User.email.ilike(pattern),
                models.User.faculty.ilike(pattern),
            )
        )

    users = query.order_by(models.User.created_at.desc(), models.User.id.desc()).all()
    return [
        schemas.AdminUserItem(
            id=u.id,
            full_name=u.full_name,
            email=u.email,
            faculty=u.faculty,
            role=u.role or "student",
            is_blocked=bool(u.is_blocked),
            skills_count=len(u.skills) if u.skills else 0,
            registrations_count=(
                len(u.event_registrations) if u.event_registrations else 0
            ),
            last_login_at=u.last_login_at,
            created_at=u.created_at,
        )
        for u in users
    ]


@router.patch("/users/{user_id}/block", response_model=schemas.AdminUserItem)
def admin_toggle_user_block(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    target_user = (
        db.query(models.User)
        .options(
            selectinload(models.User.skills),
            selectinload(models.User.event_registrations),
        )
        .filter(models.User.id == user_id)
        .first()
    )
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="İstifadəçi tapılmadı.",
        )

    if target_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin hesabları yalnız Super Admin bölməsindən idarə oluna bilər.",
        )

    target_user.is_blocked = not bool(target_user.is_blocked)
    action_code = "USER_BLOCK" if target_user.is_blocked else "USER_UNBLOCK"
    status_word = "bloklandı" if target_user.is_blocked else "blokdan çıxarıldı"

    log_admin_action(
        db=db,
        admin_user=current_admin,
        action=action_code,
        target_type="user",
        target_id=str(target_user.id),
        details=f"İstifadəçi {status_word}: {target_user.full_name} ({target_user.email})",
    )
    db.commit()
    db.refresh(target_user)

    return schemas.AdminUserItem(
        id=target_user.id,
        full_name=target_user.full_name,
        email=target_user.email,
        faculty=target_user.faculty,
        role=target_user.role or "student",
        is_blocked=bool(target_user.is_blocked),
        skills_count=len(target_user.skills) if target_user.skills else 0,
        registrations_count=(
            len(target_user.event_registrations)
            if target_user.event_registrations
            else 0
        ),
        last_login_at=target_user.last_login_at,
        created_at=target_user.created_at,
    )


@router.delete("/users/{user_id}")
def admin_delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="İstifadəçi tapılmadı.",
        )

    if target_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin hesablarını istifadəçi siyahısından silmək qadağandır.",
        )

    snapshot = f"{target_user.full_name} ({target_user.email})"
    db.delete(target_user)
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="USER_DELETE",
        target_type="user",
        target_id=str(user_id),
        details=f"İstifadəçi hesabı və əlaqəli qeydləri silindi: {snapshot}",
    )
    db.commit()
    return {"message": "İstifadəçi uğurla silindi.", "id": user_id}


@router.get("/admins", response_model=List[schemas.AdminAccountStatusItem])
def superadmin_list_admins(
    db: Session = Depends(get_db),
    current_superadmin: models.User = Depends(get_current_superadmin),
):
    """
    ONLY accessible to Super Admin (İlkin).
    Returns all 4 admin accounts' live status, login timestamps, and audit activity summary.
    """
    sync_all_configured_admins(db, get_password_hash, verify_password)
    configured_map = get_configured_admin_map()

    admin_users = (
        db.query(models.User)
        .filter(models.User.is_admin.is_(True))
        .order_by(models.User.id.asc())
        .all()
    )

    items: List[schemas.AdminAccountStatusItem] = []
    for adm in admin_users:
        key = normalize_admin_key(adm.username or adm.email)
        actions_count = (
            db.query(models.AuditLog)
            .filter(models.AuditLog.admin_id == adm.id)
            .count()
        )
        latest_log = (
            db.query(models.AuditLog)
            .filter(models.AuditLog.admin_id == adm.id)
            .order_by(models.AuditLog.created_at.desc(), models.AuditLog.id.desc())
            .first()
        )
        items.append(
            schemas.AdminAccountStatusItem(
                id=adm.id,
                username=adm.username or adm.full_name,
                role=adm.role,
                is_blocked=bool(adm.is_blocked),
                is_configured=key in configured_map,
                last_login_at=adm.last_login_at,
                created_at=adm.created_at,
                actions_count=actions_count,
                last_action=latest_log.details if latest_log else None,
                last_action_at=latest_log.created_at if latest_log else None,
            )
        )

    # Sort so Super Admin always appears first
    items.sort(key=lambda x: (0 if x.role == "superadmin" else 1, x.id))
    return items


@router.patch(
    "/admins/{admin_id}/status", response_model=schemas.AdminAccountStatusItem
)
def superadmin_toggle_admin_status(
    admin_id: int,
    db: Session = Depends(get_db),
    current_superadmin: models.User = Depends(get_current_superadmin),
):
    """
    ONLY accessible to Super Admin (İlkin).
    Suspends or reactivates any of the other 3 regular admin accounts.
    """
    target_admin = (
        db.query(models.User)
        .filter(models.User.id == admin_id, models.User.is_admin.is_(True))
        .first()
    )
    if not target_admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Admin hesabı tapılmadı.",
        )

    if target_admin.role == "superadmin" or target_admin.id == current_superadmin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Super Admin öz hesabını dayandıra bilməz.",
        )

    target_admin.is_blocked = not bool(target_admin.is_blocked)
    action_code = "ADMIN_SUSPEND" if target_admin.is_blocked else "ADMIN_ACTIVATE"
    state_label = "dayandırıldı" if target_admin.is_blocked else "aktivləşdirildi"

    log_admin_action(
        db=db,
        admin_user=current_superadmin,
        action=action_code,
        target_type="admin",
        target_id=str(target_admin.id),
        details=f"Admin hesabı {state_label}: {target_admin.username or target_admin.full_name}",
    )
    db.commit()
    db.refresh(target_admin)

    configured_map = get_configured_admin_map()
    key = normalize_admin_key(target_admin.username or target_admin.email)
    actions_count = (
        db.query(models.AuditLog)
        .filter(models.AuditLog.admin_id == target_admin.id)
        .count()
    )
    latest_log = (
        db.query(models.AuditLog)
        .filter(models.AuditLog.admin_id == target_admin.id)
        .order_by(models.AuditLog.created_at.desc(), models.AuditLog.id.desc())
        .first()
    )

    return schemas.AdminAccountStatusItem(
        id=target_admin.id,
        username=target_admin.username or target_admin.full_name,
        role=target_admin.role,
        is_blocked=bool(target_admin.is_blocked),
        is_configured=key in configured_map,
        last_login_at=target_admin.last_login_at,
        created_at=target_admin.created_at,
        actions_count=actions_count,
        last_action=latest_log.details if latest_log else None,
        last_action_at=latest_log.created_at if latest_log else None,
    )


# ==============================================================================
# e) Audit Log + One-Click Safe Demo Cleanup
# ==============================================================================


@router.get("/audit-logs", response_model=List[schemas.AuditLogResponse])
def admin_list_audit_logs(
    action: Optional[str] = Query(default=None),
    admin_username: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=150, ge=10, le=500),
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    query = db.query(models.AuditLog)

    # Regular admins can only view their own audit records;
    # ONLY Super Admin (İlkin) can view the other 3 admins' status and activity.
    if current_admin.role != "superadmin":
        query = query.filter(models.AuditLog.admin_id == current_admin.id)
    elif admin_username and admin_username.strip().lower() not in {"all", "hamısı"}:
        query = query.filter(
            func.lower(models.AuditLog.admin_username)
            == admin_username.strip().lower()
        )

    if action and action.strip().lower() not in {"all", "hamısı"}:
        query = query.filter(models.AuditLog.action == action.strip().upper())

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.AuditLog.details.ilike(pattern),
                models.AuditLog.action.ilike(pattern),
                models.AuditLog.target_type.ilike(pattern),
                models.AuditLog.target_id.ilike(pattern),
                models.AuditLog.admin_username.ilike(pattern),
            )
        )

    return (
        query.order_by(models.AuditLog.created_at.desc(), models.AuditLog.id.desc())
        .limit(limit)
        .all()
    )


@router.post("/clean-demo")
def admin_clean_demo_rows(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    summary = clean_demo_data(wipe_all_content=False)
    d = summary["deleted"]
    log_admin_action(
        db=db,
        admin_user=current_admin,
        action="CLEAN_DEMO_DATA",
        target_type="system",
        target_id="seed_cleanup",
        details=(
            f"Demo məlumatlar təmizləndi: users={d['users']}, "
            f"skills={d['skills']}, events={d['events']}, "
            f"registrations={d['event_registrations']}"
        ),
    )
    db.commit()
    return summary
