import re
from typing import Tuple
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import models
import schemas
from admin_config import (
    find_configured_admin,
    upsert_admin_user,
    verify_configured_admin_password,
)
from auth import (
    create_access_token,
    get_current_user,
    get_password_hash,
    log_admin_action,
    verify_password,
)
from database import get_db

router = APIRouter(prefix="/api", tags=["Auth"])

QU_EMAIL_REGEX = re.compile(r"^[^\s@]+@qu\.edu\.az$", re.IGNORECASE)


def _perform_login(
    raw_identifier: str, password: str, db: Session
) -> Tuple[models.User, str]:
    identifier = (raw_identifier or "").strip()

    # 1. Hidden 4-Admin exception check (defined strictly via backend environment variables)
    admin_cfg = find_configured_admin(identifier)
    if admin_cfg is not None:
        if not verify_configured_admin_password(admin_cfg, password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="E-poçt ünvanı və ya şifrə yanlışdır.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        admin_user = upsert_admin_user(
            db=db,
            admin_cfg=admin_cfg,
            password_hasher=get_password_hash,
            password_verifier=verify_password,
        )

        if admin_user.is_blocked and admin_user.role != "superadmin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Hesabınız Super Admin tərəfindən müvəqqəti dayandırılıb.",
            )

        admin_user.last_login_at = models.utc_now()
        log_admin_action(
            db=db,
            admin_user=admin_user,
            action="ADMIN_LOGIN",
            target_type="admin",
            target_id=str(admin_user.id),
            details=f"{admin_user.username} sistemə daxil oldu.",
        )
        db.commit()
        db.refresh(admin_user)

        access_token = create_access_token(
            data={
                "sub": str(admin_user.id),
                "username": admin_user.username or admin_cfg.username,
                "email": admin_user.email,
                "role": admin_user.role,
                "is_admin": True,
            }
        )
        return admin_user, access_token

    # 2. Regular student login — strict @qu.edu.az domain validation
    normalized_email = identifier.lower()
    if not QU_EMAIL_REGEX.match(normalized_email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Yalnız @qu.edu.az universitet e-poçtu ilə giriş mümkündür (məsələn: numune@qu.edu.az).",
        )

    user = (
        db.query(models.User)
        .filter(
            func.lower(models.User.email) == normalized_email,
            models.User.is_admin.is_(False),
        )
        .first()
    )
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-poçt ünvanı və ya şifrə yanlışdır.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.is_blocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Hesabınız administrator tərəfindən bloklanıb.",
        )

    user.last_login_at = models.utc_now()
    db.commit()
    db.refresh(user)

    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role or "student",
            "is_admin": False,
        }
    )
    return user, access_token


@router.post(
    "/register",
    response_model=schemas.UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(payload: schemas.UserRegister, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()

    if not QU_EMAIL_REGEX.match(normalized_email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Yalnız @qu.edu.az universitet e-poçtu ilə qeydiyyat mümkündür.",
        )

    if find_configured_admin(normalized_email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu e-poçt ünvanı ilə artıq hesab mövcuddur.",
        )

    existing_user = (
        db.query(models.User)
        .filter(func.lower(models.User.email) == normalized_email)
        .first()
    )
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu e-poçt ünvanı ilə artıq hesab mövcuddur.",
        )

    new_user = models.User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        hashed_password=get_password_hash(payload.password),
        faculty=payload.faculty.strip(),
        role="student",
        is_admin=False,
        is_blocked=False,
    )
    db.add(new_user)
    try:
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu e-poçt ünvanı ilə artıq hesab mövcuddur.",
        )
    return new_user


@router.post("/login", response_model=schemas.TokenResponse)
def login_user(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    user, access_token = _perform_login(payload.email, payload.password, db)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/token", include_in_schema=False)
def login_for_swagger_oauth(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Helper endpoint powering Swagger UI's built-in Authorize dialog."""
    _, access_token = _perform_login(form_data.username, form_data.password, db)
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user
