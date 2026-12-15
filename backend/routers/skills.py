from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

import models
import schemas
from auth import get_current_user
from database import get_db

router = APIRouter(prefix="/api/skills", tags=["Skills"])


@router.get("", response_model=List[schemas.SkillResponse])
def list_skills(
    search: Optional[str] = Query(
        default=None, description="Elanın başlığı və ya təsviri üzrə axtarış"
    ),
    category: Optional[str] = Query(
        default=None, description="Kateqoriya üzrə filtr"
    ),
    db: Session = Depends(get_db),
):
    query = db.query(models.Skill).options(joinedload(models.Skill.owner))

    if category and category.strip().lower() not in {"all", "hamısı", "bütün kateqoriyalar"}:
        clean_cat = category.strip().lower()
        query = query.filter(func.lower(models.Skill.category) == clean_cat)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Skill.title.ilike(pattern),
                models.Skill.description.ilike(pattern),
            )
        )

    return query.order_by(models.Skill.created_at.desc(), models.Skill.id.desc()).all()


@router.get("/{skill_id}", response_model=schemas.SkillResponse)
def get_skill(skill_id: int, db: Session = Depends(get_db)):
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
    return skill


@router.post(
    "",
    response_model=schemas.SkillResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_skill(
    payload: schemas.SkillCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    new_skill = models.Skill(
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        price=payload.price,
        contact_info=payload.contact_info.strip(),
        user_id=current_user.id,
    )
    db.add(new_skill)
    db.commit()
    db.refresh(new_skill)
    return (
        db.query(models.Skill)
        .options(joinedload(models.Skill.owner))
        .filter(models.Skill.id == new_skill.id)
        .first()
    )


@router.put("/{skill_id}", response_model=schemas.SkillResponse)
def update_skill(
    skill_id: int,
    payload: schemas.SkillUpdate,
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

    if skill.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Yalnız öz elanınızı redaktə edə bilərsiniz.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(skill, field, value)

    db.commit()
    db.refresh(skill)
    return skill


@router.delete("/{skill_id}")
def delete_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Elan tapılmadı.",
        )

    if skill.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Yalnız öz elanınızı silə bilərsiniz.",
        )

    db.delete(skill)
    db.commit()
    return {"message": "Elan uğurla silindi.", "id": skill_id}
