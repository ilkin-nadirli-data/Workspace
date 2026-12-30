from typing import List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

import models
import schemas
from auth import get_current_user
from database import get_db
from routers.notifications import create_notification

router = APIRouter(prefix="/api", tags=["Applications"])


def _serialize_outgoing(app_obj: models.Application) -> schemas.OutgoingApplicationResponse:
    skill = app_obj.skill
    owner_name = (
        skill.owner.full_name if (skill and getattr(skill, "owner", None)) else None
    )
    return schemas.OutgoingApplicationResponse(
        id=app_obj.id,
        skill_id=app_obj.skill_id,
        applicant_id=app_obj.applicant_id,
        message=app_obj.message,
        status=app_obj.status,
        created_at=app_obj.created_at,
        updated_at=app_obj.updated_at or app_obj.created_at,
        skill_title=skill.title if skill else "Silinmiş elan",
        skill_category=skill.category if skill else "—",
        skill_status=skill.status if skill else "closed",
        skill_contact_info=skill.contact_info if skill else None,
        skill_owner_name=owner_name,
    )


def _serialize_incoming(app_obj: models.Application) -> schemas.IncomingApplicationResponse:
    skill = app_obj.skill
    return schemas.IncomingApplicationResponse(
        id=app_obj.id,
        skill_id=app_obj.skill_id,
        applicant_id=app_obj.applicant_id,
        message=app_obj.message,
        status=app_obj.status,
        created_at=app_obj.created_at,
        updated_at=app_obj.updated_at or app_obj.created_at,
        skill_title=skill.title if skill else "Elan",
        skill_category=skill.category if skill else "—",
        applicant=schemas.ApplicantBrief.model_validate(app_obj.applicant),
    )


@router.post(
    "/skills/{skill_id}/apply",
    response_model=schemas.OutgoingApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_skill(
    skill_id: int,
    payload: Optional[schemas.ApplicationCreate] = Body(default=None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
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

    if skill.user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Öz elanınıza müraciət edə bilməzsiniz.",
        )

    if skill.status != "active":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu elan bağlanıb, yeni müraciətlər qəbul edilmir.",
        )

    existing = (
        db.query(models.Application)
        .filter(
            models.Application.skill_id == skill_id,
            models.Application.applicant_id == current_user.id,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu elana artıq müraciət göndərmisiniz.",
        )

    clean_msg = (
        payload.message.strip()
        if payload and payload.message and payload.message.strip()
        else None
    )

    new_app = models.Application(
        skill_id=skill_id,
        applicant_id=current_user.id,
        message=clean_msg,
        status="pending",
    )
    db.add(new_app)

    create_notification(
        db=db,
        user_id=skill.user_id,
        notif_type="application_received",
        title="Yeni müraciət daxil oldu",
        message=f"{current_user.full_name} \"{skill.title}\" elanınıza müraciət göndərdi.",
        link="/profile?tab=incoming",
    )

    try:
        db.commit()
        db.refresh(new_app)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu elana artıq müraciət göndərmisiniz.",
        )

    new_app.skill = skill
    return _serialize_outgoing(new_app)


@router.get(
    "/applications/me",
    response_model=List[schemas.OutgoingApplicationResponse],
)
def list_my_outgoing_applications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    apps = (
        db.query(models.Application)
        .options(
            joinedload(models.Application.skill).joinedload(models.Skill.owner)
        )
        .filter(models.Application.applicant_id == current_user.id)
        .order_by(
            models.Application.created_at.desc(),
            models.Application.id.desc(),
        )
        .all()
    )
    return [_serialize_outgoing(item) for item in apps]


@router.get(
    "/applications/incoming",
    response_model=List[schemas.IncomingApplicationResponse],
)
def list_incoming_applications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    apps = (
        db.query(models.Application)
        .join(models.Skill, models.Application.skill_id == models.Skill.id)
        .options(
            joinedload(models.Application.skill),
            joinedload(models.Application.applicant),
        )
        .filter(models.Skill.user_id == current_user.id)
        .order_by(
            models.Application.created_at.desc(),
            models.Application.id.desc(),
        )
        .all()
    )
    return [_serialize_incoming(item) for item in apps]


@router.patch(
    "/applications/{app_id}",
    response_model=schemas.IncomingApplicationResponse,
)
def update_application_status(
    app_id: int,
    payload: schemas.ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    app_obj = (
        db.query(models.Application)
        .options(
            joinedload(models.Application.skill),
            joinedload(models.Application.applicant),
        )
        .filter(models.Application.id == app_id)
        .first()
    )
    if not app_obj or not app_obj.skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Müraciət tapılmadı.",
        )

    if app_obj.skill.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Yalnız öz elanınıza gələn müraciətləri cavablandıra bilərsiniz.",
        )

    app_obj.status = payload.status
    app_obj.updated_at = models.utc_now()

    if payload.status == "accepted":
        create_notification(
            db=db,
            user_id=app_obj.applicant_id,
            notif_type="application_accepted",
            title="Müraciətiniz qəbul edildi",
            message=f"\"{app_obj.skill.title}\" elanına göndərdiyiniz müraciət qəbul edildi.",
            link="/profile?tab=outgoing",
        )
    else:
        create_notification(
            db=db,
            user_id=app_obj.applicant_id,
            notif_type="application_rejected",
            title="Müraciətiniz rədd edildi",
            message=f"\"{app_obj.skill.title}\" elanına göndərdiyiniz müraciət rədd edildi.",
            link="/profile?tab=outgoing",
        )

    db.commit()
    db.refresh(app_obj)
    return _serialize_incoming(app_obj)
