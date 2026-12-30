"""
Hidden 4-Admin configuration loader and database synchronizer.

Admin credentials are read strictly from environment variables (never hardcoded):
  1) Individual variables (recommended for Render):
     - SUPERADMIN_USER (e.g. İlkin) & SUPERADMIN_PASS
     - ADMIN_1_USER & ADMIN_1_PASS
     - ADMIN_2_USER & ADMIN_2_PASS
     - ADMIN_3_USER & ADMIN_3_PASS
  2) Or JSON array variable:
     - ADMIN_ACCOUNTS_JSON='[{"username":"İlkin","password":"...","role":"superadmin"}, ...]'
"""

import json
import logging
import os
import secrets
import unicodedata
from dataclasses import dataclass
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

import models

logger = logging.getLogger("fifsspace.admin_config")

MAX_ADMIN_ACCOUNTS = 4


@dataclass(frozen=True)
class ConfiguredAdmin:
    slot: str
    username: str
    normalized_key: str
    password: str
    role: str  # "superadmin" | "admin"


def normalize_admin_key(value: str) -> str:
    """
    Unicode-safe case-insensitive identifier normalization that properly handles
    Azerbaijani / Turkish dotted & dotless I ('İ', 'I', 'ı', 'i').
    """
    s = (value or "").strip()
    if not s:
        return ""
    s = s.replace("İ", "i").replace("I", "i").replace("ı", "i")
    s = unicodedata.normalize("NFKC", s).lower().replace("\u0307", "")
    return s


def load_configured_admins() -> List[ConfiguredAdmin]:
    """
    Load up to 4 admin definitions (1 Super Admin + up to 3 regular Admins)
    from environment variables. Slots without a non-empty password are ignored.
    """
    admins: List[ConfiguredAdmin] = []
    seen_keys = set()

    raw_json = os.getenv("ADMIN_ACCOUNTS_JSON", "").strip()
    if raw_json:
        try:
            parsed = json.loads(raw_json)
            if isinstance(parsed, list):
                has_super = False
                for idx, entry in enumerate(parsed):
                    if len(admins) >= MAX_ADMIN_ACCOUNTS or not isinstance(entry, dict):
                        break
                    uname = str(entry.get("username", "")).strip()
                    pwd = str(entry.get("password", ""))
                    role = str(entry.get("role", "admin")).strip().lower()
                    if not uname or not pwd:
                        continue
                    if role not in {"superadmin", "admin"}:
                        role = "admin"
                    if role == "superadmin":
                        if has_super:
                            role = "admin"
                        else:
                            has_super = True
                    key = normalize_admin_key(uname)
                    if not key or key in seen_keys:
                        continue
                    seen_keys.add(key)
                    slot = "superadmin" if role == "superadmin" else f"admin_{idx}"
                    admins.append(
                        ConfiguredAdmin(
                            slot=slot,
                            username=uname,
                            normalized_key=key,
                            password=pwd,
                            role=role,
                        )
                    )
        except json.JSONDecodeError:
            logger.error("ADMIN_ACCOUNTS_JSON environment variable is not valid JSON.")

    # Individual environment variables (easy to manage in Render dashboard)
    super_pass = os.getenv("SUPERADMIN_PASS", "")
    super_user = (
        os.getenv("SUPERADMIN_USER", "İlkin").strip().strip('"').strip("'").strip()
        or "İlkin"
    )
    if super_pass and len(admins) < MAX_ADMIN_ACCOUNTS:
        key = normalize_admin_key(super_user)
        if key and key not in seen_keys and not any(a.role == "superadmin" for a in admins):
            seen_keys.add(key)
            admins.insert(
                0,
                ConfiguredAdmin(
                    slot="superadmin",
                    username=super_user,
                    normalized_key=key,
                    password=super_pass,
                    role="superadmin",
                ),
            )

    for idx in (1, 2, 3):
        if len(admins) >= MAX_ADMIN_ACCOUNTS:
            break
        u_val = (
            os.getenv(f"ADMIN_{idx}_USER", "").strip().strip('"').strip("'").strip()
        )
        p_val = os.getenv(f"ADMIN_{idx}_PASS", "")
        if not u_val or not p_val:
            continue
        key = normalize_admin_key(u_val)
        if not key or key in seen_keys:
            continue
        seen_keys.add(key)
        admins.append(
            ConfiguredAdmin(
                slot=f"admin_{idx}",
                username=u_val,
                normalized_key=key,
                password=p_val,
                role="admin",
            )
        )

    return admins[:MAX_ADMIN_ACCOUNTS]


def get_configured_admin_map() -> Dict[str, ConfiguredAdmin]:
    return {adm.normalized_key: adm for adm in load_configured_admins()}


def find_configured_admin(identifier: str) -> Optional[ConfiguredAdmin]:
    key = normalize_admin_key(identifier)
    if not key:
        return None
    return get_configured_admin_map().get(key)


def verify_configured_admin_password(admin_cfg: ConfiguredAdmin, candidate_password: str) -> bool:
    if not admin_cfg.password or not candidate_password:
        return False
    return secrets.compare_digest(
        admin_cfg.password.encode("utf-8"),
        candidate_password.encode("utf-8"),
    )


def upsert_admin_user(
    db: Session,
    admin_cfg: ConfiguredAdmin,
    password_hasher,
    password_verifier,
) -> models.User:
    """
    Ensure the configured admin has a corresponding `models.User` row in the DB.
    Preserves `is_blocked` for regular admins while guaranteeing Super Admin is never blocked.
    """
    all_admins = db.query(models.User).filter(models.User.is_admin.is_(True)).all()
    matched_user: Optional[models.User] = None
    for candidate in all_admins:
        cand_key = normalize_admin_key(candidate.username or candidate.email)
        if cand_key == admin_cfg.normalized_key:
            matched_user = candidate
            break

    if matched_user is None:
        # Also check if any row shares the exact email/username string
        matched_user = (
            db.query(models.User)
            .filter(
                (models.User.username == admin_cfg.username)
                | (models.User.email == admin_cfg.username)
            )
            .first()
        )

    faculty_label = (
        "FİFSSPACE Super Admin" if admin_cfg.role == "superadmin" else "FİFSSPACE Admin"
    )

    if matched_user is None:
        matched_user = models.User(
            full_name=admin_cfg.username,
            email=admin_cfg.username,
            username=admin_cfg.username,
            hashed_password=password_hasher(admin_cfg.password),
            faculty=faculty_label,
            role=admin_cfg.role,
            is_admin=True,
            is_blocked=False,
        )
        db.add(matched_user)
        db.commit()
        db.refresh(matched_user)
        return matched_user

    changed = False
    if matched_user.username != admin_cfg.username:
        matched_user.username = admin_cfg.username
        changed = True
    if matched_user.full_name != admin_cfg.username:
        matched_user.full_name = admin_cfg.username
        changed = True
    if matched_user.email != admin_cfg.username:
        matched_user.email = admin_cfg.username
        changed = True
    if matched_user.role != admin_cfg.role:
        matched_user.role = admin_cfg.role
        changed = True
    if not matched_user.is_admin:
        matched_user.is_admin = True
        changed = True
    if matched_user.faculty != faculty_label:
        matched_user.faculty = faculty_label
        changed = True
    if admin_cfg.role == "superadmin" and matched_user.is_blocked:
        matched_user.is_blocked = False
        changed = True

    try:
        pw_matches = password_verifier(admin_cfg.password, matched_user.hashed_password)
    except Exception:
        pw_matches = False
    if not pw_matches:
        matched_user.hashed_password = password_hasher(admin_cfg.password)
        changed = True

    if changed:
        db.commit()
        db.refresh(matched_user)

    return matched_user


def sync_all_configured_admins(db: Session, password_hasher, password_verifier) -> List[models.User]:
    configured = load_configured_admins()
    synced: List[models.User] = []
    for cfg in configured:
        synced.append(upsert_admin_user(db, cfg, password_hasher, password_verifier))
    return synced
