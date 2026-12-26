import logging
import os
import re
import socket
from pathlib import Path
from typing import Optional, Tuple

from dotenv import load_dotenv
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import declarative_base, sessionmaker

logger = logging.getLogger("fifsspace.database")

# Load backend/.env if present
ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

DEFAULT_SQLITE_URL = "sqlite:///./bridge.db"

SUPABASE_DIRECT_HOST_RE = re.compile(
    r"^db\.([a-z0-9-]+)\.supabase\.co$", re.IGNORECASE
)

# Official AWS IPv6 /32 prefixes mapped to Supabase AWS regions
AWS_IPV6_PREFIX_TO_REGION = {
    "2a05:d018:": "eu-west-1",
    "2a05:d014:": "eu-central-1",
    "2a05:d01c:": "eu-west-2",
    "2a05:d012:": "eu-west-3",
    "2a05:d016:": "eu-north-1",
    "2a05:d024:": "eu-central-2",
    "2600:1f18:": "us-east-1",
    "2600:1f16:": "us-east-2",
    "2600:1f1c:": "us-west-1",
    "2600:1f14:": "us-west-2",
    "2600:1f10:": "ca-central-1",
    "2600:1f28:": "sa-east-1",
    "2406:da18:": "ap-southeast-1",
    "2406:da14:": "ap-northeast-1",
    "2406:da12:": "ap-northeast-2",
    "2406:da1c:": "ap-southeast-2",
    "2406:da1a:": "ap-south-1",
}


def _normalize_database_url(raw_url: str) -> str:
    url = (raw_url or "").strip().strip('"').strip("'")
    if not url:
        return DEFAULT_SQLITE_URL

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


def _attach_sqlite_pragma(sqlite_engine: Engine) -> Engine:
    @event.listens_for(sqlite_engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return sqlite_engine


def _create_sqlite_engine(sqlite_url: str = DEFAULT_SQLITE_URL) -> Engine:
    eng = create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False},
        pool_pre_ping=False,
    )
    return _attach_sqlite_pragma(eng)


def _create_pg_engine(pg_url: str) -> Engine:
    if pg_url.startswith("postgresql+psycopg://"):
        pg_connect_args = {
            "prepare_threshold": None,
            "connect_timeout": 5,
        }
    else:
        pg_connect_args = {"connect_timeout": 5}

    return create_engine(
        pg_url,
        connect_args=pg_connect_args,
        pool_pre_ping=True,
    )


def _probe_engine(candidate: Engine) -> None:
    with candidate.connect() as conn:
        conn.execute(text("SELECT 1"))


def _detect_supabase_region(host: str, port: int) -> Optional[str]:
    env_region = os.getenv("SUPABASE_REGION", "").strip().lower()
    if env_region:
        return env_region

    try:
        infos = socket.getaddrinfo(host, port, socket.AF_INET6, socket.SOCK_STREAM)
        for info in infos:
            ipv6_addr = info[4][0].lower()
            for prefix, region in AWS_IPV6_PREFIX_TO_REGION.items():
                if ipv6_addr.startswith(prefix):
                    return region
    except OSError:
        pass
    return None


def _tcp_reachable(host: str, port: int, timeout: float = 2.0) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def _try_supabase_ipv4_pooler(pg_url: str) -> Optional[Tuple[Engine, str]]:
    """
    Render containers are IPv4-only, while Supabase's direct host `db.<ref>.supabase.co`
    resolves only to IPv6 (`AAAA`). Automatically rewrite and probe Supabase's IPv4
    Supavisor pooler (`aws-0/1-<region>.pooler.supabase.com`) when direct connect fails.
    """
    try:
        url_obj = make_url(pg_url)
    except Exception:
        return None

    host = url_obj.host or ""
    match = SUPABASE_DIRECT_HOST_RE.match(host)
    if not match:
        return None

    project_ref = match.group(1)
    detected_region = _detect_supabase_region(host, url_obj.port or 5432)
    if not detected_region:
        # Host has no valid AWS IPv6 AAAA record (and SUPABASE_REGION is unset)
        return None

    base_user = url_obj.username or "postgres"
    pooler_user = (
        base_user
        if base_user.endswith(f".{project_ref}")
        else f"{base_user}.{project_ref}"
    )
    query = dict(url_obj.query)
    query.setdefault("sslmode", "require")

    for shard in ("aws-0", "aws-1"):
        pooler_host = f"{shard}-{detected_region}.pooler.supabase.com"
        for port in (5432, 6543):
            if not _tcp_reachable(pooler_host, port, timeout=2.0):
                continue

            candidate_url = url_obj.set(
                username=pooler_user,
                host=pooler_host,
                port=port,
                query=query,
            ).render_as_string(hide_password=False)

            candidate_engine = _create_pg_engine(candidate_url)
            try:
                _probe_engine(candidate_engine)
                logger.warning(
                    "Direct Supabase IPv6 host (%s) is unreachable from IPv4 network; "
                    "automatically connected via Supabase IPv4 Pooler (%s:%s).",
                    host,
                    pooler_host,
                    port,
                )
                return candidate_engine, candidate_url
            except Exception as exc:
                candidate_engine.dispose()
                err_text = str(exc).lower()
                # Wrong shard returns "tenant or user not found"; move to next shard immediately
                if "tenant or user not found" in err_text:
                    break
                # Password mismatch on right shard won't succeed on other ports/shards
                if "password authentication failed" in err_text:
                    logger.error(
                        "Supabase IPv4 Pooler (%s) reached, but password authentication failed.",
                        pooler_host,
                    )
                    return None
    return None


def _initialize_engine(raw_url: str) -> Tuple[Engine, str, bool, str]:
    normalized_url = _normalize_database_url(raw_url)
    if normalized_url.startswith("sqlite"):
        return _create_sqlite_engine(normalized_url), normalized_url, True, "sqlite"

    try:
        primary_engine = _create_pg_engine(normalized_url)
        _probe_engine(primary_engine)
        return primary_engine, normalized_url, False, "postgresql"
    except Exception as primary_exc:
        try:
            primary_engine.dispose()  # type: ignore[PossiblyUnboundVariable]
        except Exception:
            pass

        pooler_result = _try_supabase_ipv4_pooler(normalized_url)
        if pooler_result is not None:
            pooler_engine, pooler_url = pooler_result
            return pooler_engine, pooler_url, False, "postgresql"

        if os.getenv("STRICT_DATABASE", "").strip().lower() in {"1", "true", "yes"}:
            raise

        logger.error(
            "PostgreSQL connection failed (%s). Falling back to local SQLite (%s) "
            "so the API service starts cleanly.",
            primary_exc.__class__.__name__,
            DEFAULT_SQLITE_URL,
        )
        return (
            _create_sqlite_engine(DEFAULT_SQLITE_URL),
            DEFAULT_SQLITE_URL,
            True,
            "sqlite_fallback",
        )


raw_database_url = os.getenv("DATABASE_URL", DEFAULT_SQLITE_URL)
engine, DATABASE_URL, IS_SQLITE, ACTIVE_DB_BACKEND = _initialize_engine(raw_database_url)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
