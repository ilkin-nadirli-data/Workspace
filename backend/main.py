import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models  # noqa: F401 - ensures SQLAlchemy models are registered on Base
from database import ACTIVE_DB_BACKEND, Base, engine
from routers import auth, events, skills
from seed import seed_database

logger = logging.getLogger("fifsspace.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        Base.metadata.create_all(bind=engine)
        seed_database()
    except Exception as exc:
        logger.exception("Database initialization warning during startup: %s", exc)
    yield


app = FastAPI(
    title="FİFSSPACE — Qarabağ Universiteti Tələbə Platforması API",
    description="FİFSSPACE — Qarabağ Universiteti tələbələri üçün bacarıq, layihə və tədbir platformasının FastAPI backend xidməti.",
    version="1.0.0",
    lifespan=lifespan,
)

extra_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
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


@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "FİFSSPACE API",
        "database": ACTIVE_DB_BACKEND,
        "docs": "/docs",
    }
