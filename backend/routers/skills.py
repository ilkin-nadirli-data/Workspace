import json
import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

import models
import schemas
from auth import get_current_user
from cache import invalidate_skills_cache, public_cache
from database import get_db

router = APIRouter(prefix="/api/skills", tags=["Skills"])


@router.get("", response_model=schemas.PaginatedSkillsResponse)
def list_skills(
    search: Optional[str] = Query(
        default=None, description="Elanın başlığı, təsviri və ya bacarıqlar üzrə axtarış"
    ),
    category: Optional[str] = Query(
        default=None, description="Kateqoriya üzrə filtr"
    ),
    work_format: Optional[str] = Query(
        default=None, description="İş formatı üzrə filtr (Əyani, Onlayn, Hibrid)"
    ),
    skill_status: Optional[str] = Query(
        default="active",
        alias="status",
        description="Elan statusu üzrə filtr (active, closed, all)",
    ),
    page: int = Query(default=1, ge=1, description="Səhifə nömrəsi"),
    page_size: int = Query(
        default=12, ge=1, le=50, description="Səhifə ölçüsü (maksimum 50)"
    ),
    db: Session = Depends(get_db),
):
    cache_key = (
        f"skills:{(search or '').strip().lower()}|"
        f"{(category or '').strip().lower()}|"
        f"{(work_format or '').strip().lower()}|"
        f"{(skill_status or 'active').strip().lower()}|"
        f"{page}|{page_size}"
    )
    cached = public_cache.get(cache_key)
    if cached is not None:
        return cached

    query = db.query(models.Skill)

    if skill_status and skill_status.strip().lower() not in {"all", "hamısı"}:
        query = query.filter(
            func.lower(models.Skill.status) == skill_status.strip().lower()
        )

    if category and category.strip().lower() not in {
        "all",
        "hamısı",
        "bütün kateqoriyalar",
    }:
        clean_cat = category.strip().lower()
        query = query.filter(func.lower(models.Skill.category) == clean_cat)

    if work_format and work_format.strip().lower() not in {"all", "hamısı"}:
        clean_fmt = work_format.strip().lower()
        query = query.filter(func.lower(models.Skill.work_format) == clean_fmt)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.Skill.title.ilike(pattern),
                models.Skill.description.ilike(pattern),
                models.Skill.required_skills.ilike(pattern),
                models.Skill.location.ilike(pattern),
            )
        )

    total = query.order_by(None).count()
    total_pages = max(1, math.ceil(total / page_size)) if total else 1
    rows = (
        query.options(joinedload(models.Skill.owner))
        .order_by(models.Skill.created_at.desc(), models.Skill.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    result = schemas.PaginatedSkillsResponse(
        items=[schemas.SkillResponse.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
    public_cache.set(cache_key, result, ttl=45.0)
    return result


@router.get("/me", response_model=List[schemas.SkillResponse])
def list_my_skills(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Skill)
        .options(joinedload(models.Skill.owner))
        .filter(models.Skill.user_id == current_user.id)
        .order_by(models.Skill.created_at.desc(), models.Skill.id.desc())
        .all()
    )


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
        required_skills=json.dumps(payload.required_skills, ensure_ascii=False),
        work_format=payload.work_format.strip() if payload.work_format else None,
        location=payload.location.strip() if payload.location else None,
        commitment=payload.commitment.strip() if payload.commitment else None,
        button_text=payload.button_text.strip() if payload.button_text else "Müraciət et",
        price=payload.price,
        contact_info=payload.contact_info.strip(),
        status=payload.status,
        user_id=current_user.id,
    )
    db.add(new_skill)
    try:
        db.commit()
        db.refresh(new_skill)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Elan məlumatları verilənlər bazası məhdudiyyətlərinə uyğun deyil.",
        )

    invalidate_skills_cache()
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
        if field == "required_skills" and value is not None:
            value = json.dumps(value, ensure_ascii=False)
        elif isinstance(value, str):
            value = value.strip()
        setattr(skill, field, value)

    try:
        db.commit()
        db.refresh(skill)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Elan yenilənərkən verilənlər bazası ziddiyyəti baş verdi.",
        )
    invalidate_skills_cache()
    return skill


@router.patch("/{skill_id}/status", response_model=schemas.SkillResponse)
def toggle_own_skill_status(
    skill_id: int,
    payload: Optional[schemas.StatusTogglePayload] = None,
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
            detail="Yalnız öz elanınızın statusunu dəyişə bilərsiniz.",
        )

    if payload and payload.status:
        skill.status = payload.status
    else:
        skill.status = "closed" if skill.status == "active" else "active"

    db.commit()
    db.refresh(skill)
    invalidate_skills_cache()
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
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Elanı silmək mümkün olmadı.",
        )
    invalidate_skills_cache()
    return {"message": "Elan uğurla silindi.", "id": skill_id}
