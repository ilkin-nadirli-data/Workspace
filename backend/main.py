import logging
import os
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models  # noqa: F401 - ensures SQLAlchemy models are registered on Base
from admin_config import sync_all_configured_admins
from auth import get_password_hash, verify_password
from cache import public_cache
from clean_demo import clean_demo_data
from database import ACTIVE_DB_BACKEND, Base, IS_SQLITE, SessionLocal, engine, get_db
from migrations import run_safe_migrations
from routers import admin, applications, auth, events, notifications, skills

logger = logging.getLogger("fifsspace.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        # 1. Create any missing tables without automatic demo seeding
        Base.metadata.create_all(bind=engine)

        # 2. Safely migrate pre-existing PostgreSQL (Supabase) / SQLite tables & indexes
        run_safe_migrations(engine, IS_SQLITE)

        # 3. Sync env-configured hidden admin accounts (if env vars are set)
        db = SessionLocal()
        try:
            sync_all_configured_admins(db, get_password_hash, verify_password)
        finally:
            db.close()

        # 4. Optional startup check to purge old demo/seed rows when CLEAN_DEMO_ON_STARTUP=true
        clean_flag = (
            os.getenv("CLEAN_DEMO_ON_STARTUP", "")
            .strip()
            .strip('"')
            .strip("'")
            .lower()
        )
        if clean_flag in {"1", "true", "yes"}:
            cleaned = clean_demo_data(wipe_all_content=False)
            logger.info("CLEAN_DEMO_ON_STARTUP executed successfully: %s", cleaned)
    except Exception as exc:
        logger.exception("Database initialization warning during startup: %s", exc)
    yield


app = FastAPI(
    title="FİFSSPACE — Qarabağ Universiteti Tələbə Platforması API",
    description="FİFSSPACE — Qarabağ Universiteti tələbələri üçün bacarıq, layihə və tədbir platformasının FastAPI backend xidməti.",
    version="1.2.0",
    lifespan=lifespan,
)

extra_origins = [
    origin.strip().strip('"').strip("'")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip().strip('"').strip("'")
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://fifsspace.vercel.app",
        *extra_origins,
    ],
    allow_origin_regex=r"https://.*\.(netlify\.app|vercel\.app|onrender\.com)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(skills.router)
app.include_router(events.router)
app.include_router(applications.router)
app.include_router(notifications.router)
app.include_router(admin.router)


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"], include_in_schema=False)
def lightweight_health():
    """Zero-query lightweight health endpoint for uptime monitors and cold-start wake-ups."""
    return {"status": "ok"}


@app.get("/api/stats", tags=["Public"])
def public_platform_stats(db: Session = Depends(get_db)):
    """Cached public summary statistics & active category counts (60s TTL)."""
    cached = public_cache.get("public_stats")
    if cached is not None:
        return cached

    active_skills = (
        db.query(models.Skill).filter(models.Skill.status == "active").count()
    )
    active_events = (
        db.query(models.Event)
        .filter(models.Event.status.in_(["active", "upcoming"]))
        .count()
    )
    payload = {
        "active_skills": active_skills,
        "active_events": active_events,
    }
    public_cache.set("public_stats", payload, ttl=60.0)
    return payload


@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "FİFSSPACE API",
        "database": ACTIVE_DB_BACKEND,
        "docs": "/docs",
    }
