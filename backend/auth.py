import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwk, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

import models
from admin_config import find_configured_admin, upsert_admin_user
from database import get_db

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

DEFAULT_DEV_SECRET = "fifsspace-karabakh-university-dev-secret-key-2026"
ALGORITHM = "HS256"


def _parse_expire_minutes(raw_value: Optional[str]) -> int:
    cleaned = (raw_value or "").strip().strip('"').strip("'").strip()
    if not cleaned:
        return 1440
    try:
        parsed = int(cleaned)
        return parsed if parsed > 0 else 1440
    except ValueError:
        return 1440


_RAW_ENV_SECRET = os.getenv("SECRET_KEY") or ""
SECRET_KEY = (
    _RAW_ENV_SECRET.strip().strip('"').strip("'").strip() or DEFAULT_DEV_SECRET
)

# Pre-construct HMAC Key objects so python-jose never runs `json.loads(key)` during
# `jwt.decode()` (which otherwise strips surrounding quotes from Render env vars and
# causes `jwt.decode` to fail on tokens just signed by `jwt.encode`).
SIGNING_KEY = jwk.construct(SECRET_KEY.encode("utf-8"), ALGORITHM)
_LEGACY_RAW_SIGNING_KEY = (
    jwk.construct(_RAW_ENV_SECRET.encode("utf-8"), ALGORITHM)
    if _RAW_ENV_SECRET and _RAW_ENV_SECRET != SECRET_KEY
    else None
)

ACCESS_TOKEN_EXPIRE_MINUTES = _parse_expire_minutes(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES")
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/token")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now_utc = datetime.now(timezone.utc)
    expire = now_utc + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update(
        {
            "iat": int(now_utc.timestamp()),
            "exp": int(expire.timestamp()),
        }
    )
    if "sub" in to_encode and to_encode["sub"] is not None:
        to_encode["sub"] = str(to_encode["sub"])
    return jwt.encode(to_encode, SIGNING_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    cleaned_token = (token or "").strip()
    if cleaned_token.lower().startswith("bearer "):
        cleaned_token = cleaned_token[7:].strip()

    decode_opts = {"leeway": 30}
    try:
        return jwt.decode(
            cleaned_token,
            SIGNING_KEY,
            algorithms=[ALGORITHM],
            options=decode_opts,
        )
    except JWTError:
        if _LEGACY_RAW_SIGNING_KEY is not None:
            return jwt.decode(
                cleaned_token,
                _LEGACY_RAW_SIGNING_KEY,
                algorithms=[ALGORITHM],
                options=decode_opts,
            )
        raise


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Autentifikasiya uğursuz oldu. Zəhmət olmasa yenidən daxil olun.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        sub_raw = payload.get("sub")
        if sub_raw is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    is_admin_claim = bool(payload.get("is_admin")) or payload.get("role") in {
        "admin",
        "superadmin",
    }
    admin_identifier = (
        payload.get("username")
        or payload.get("email")
        or (str(sub_raw) if not str(sub_raw).isdigit() else "")
    )

    user: Optional[models.User] = None
    try:
        user_id = int(sub_raw)
        user = db.query(models.User).filter(models.User.id == user_id).first()
    except (TypeError, ValueError):
        user = None

    # Resilient lookup/auto-sync for the 4 env-configured hidden admin accounts
    if is_admin_claim:
        admin_cfg = find_configured_admin(admin_identifier)
        if admin_cfg is None and user is not None:
            admin_cfg = find_configured_admin(user.username or user.email)

        if admin_cfg is not None and (user is None or not user.is_admin):
            user = upsert_admin_user(
                db=db,
                admin_cfg=admin_cfg,
                password_hasher=get_password_hash,
                password_verifier=verify_password,
            )

    if user is None:
        raise credentials_exception

    if getattr(user, "is_blocked", False) and getattr(user, "role", "student") != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Hesabınız bloklanıb və ya fəaliyyəti dayandırılıb.",
        )

    return user


def get_current_admin(
    current_user: models.User = Depends(get_current_user),
) -> models.User:
    if not current_user.is_admin or current_user.role not in {"admin", "superadmin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu bölməyə giriş icazəniz yoxdur.",
        )

    configured = find_configured_admin(current_user.username or current_user.email)
    if configured is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin sessiyası aktiv deyil.",
        )

    return current_user


def get_current_superadmin(
    current_admin: models.User = Depends(get_current_admin),
) -> models.User:
    if current_admin.role != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu əməliyyat yalnız Super Admin (İlkin) üçün əlçatandır.",
        )
    return current_admin


def log_admin_action(
    db: Session,
    admin_user: models.User,
    action: str,
    target_type: str,
    target_id: Optional[str] = None,
    details: Optional[str] = None,
) -> models.AuditLog:
    entry = models.AuditLog(
        admin_id=admin_user.id,
        admin_username=admin_user.username or admin_user.full_name,
        admin_role=admin_user.role or "admin",
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id is not None else None,
        details=details,
    )
    db.add(entry)
    return entry
