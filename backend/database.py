import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker

# Load backend/.env if present
ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

def _normalize_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    # Normalize legacy postgres:// scheme for SQLAlchemy 2.x compatibility (Supabase/Render)
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)

    # SQLAlchemy 2.1+ defaults bare postgresql:// to psycopg (v3); explicitly bind
    # whichever PostgreSQL driver is installed so both psycopg v3 and psycopg2 work reliably.
    if url.startswith("postgresql://"):
        try:
            import psycopg  # noqa: F401

            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        except ImportError:
            try:
                import psycopg2  # noqa: F401

                return url.replace("postgresql://", "postgresql+psycopg2://", 1)
            except ImportError:
                return url
    return url


raw_database_url = os.getenv("DATABASE_URL", "sqlite:///./bridge.db")
DATABASE_URL = _normalize_database_url(raw_database_url)

IS_SQLITE = DATABASE_URL.startswith("sqlite")
if IS_SQLITE:
    connect_args = {"check_same_thread": False}
elif DATABASE_URL.startswith("postgresql+psycopg://"):
    # Disable auto-prepared statements for compatibility with PgBouncer / Supabase poolers
    connect_args = {"prepare_threshold": None}
else:
    connect_args = {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=not IS_SQLITE,
)

if IS_SQLITE:
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
