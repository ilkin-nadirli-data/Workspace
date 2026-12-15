from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models  # noqa: F401 - ensures SQLAlchemy models are registered on Base
from database import Base, engine
from routers import auth, events, skills
from seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield


app = FastAPI(
    title="UniGroup / Bridge — Qarabağ Universiteti Tələbə Platforması API",
    description="Qarabağ Universiteti tələbələri üçün bacarıq, layihə və tədbir platformasının FastAPI backend xidməti.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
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
        "service": "UniGroup / Bridge API",
        "docs": "/docs",
    }
