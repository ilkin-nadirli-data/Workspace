import logging
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

logger = logging.getLogger("fifsspace.migrations")


def run_safe_migrations(engine: Engine, is_sqlite: bool) -> None:
    """
    Idempotently apply schema additions to pre-existing PostgreSQL (Supabase)
    or SQLite databases without dropping or corrupting existing rows.
    """
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    if "users" in existing_tables:
        user_cols = {col["name"] for col in inspector.get_columns("users")}
        bool_false = "0" if is_sqlite else "FALSE"
        ts_type = "DATETIME" if is_sqlite else "TIMESTAMPTZ"

        alter_statements = []
        if "username" not in user_cols:
            alter_statements.append("ALTER TABLE users ADD COLUMN username VARCHAR(100)")
        if "role" not in user_cols:
            alter_statements.append(
                "ALTER TABLE users ADD COLUMN role VARCHAR(30) NOT NULL DEFAULT 'student'"
            )
        if "is_admin" not in user_cols:
            alter_statements.append(
                f"ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT {bool_false}"
            )
        if "is_blocked" not in user_cols:
            alter_statements.append(
                f"ALTER TABLE users ADD COLUMN is_blocked BOOLEAN NOT NULL DEFAULT {bool_false}"
            )
        if "last_login_at" not in user_cols:
            alter_statements.append(
                f"ALTER TABLE users ADD COLUMN last_login_at {ts_type}"
            )

        for stmt in alter_statements:
            try:
                with engine.begin() as conn:
                    conn.execute(text(stmt))
            except Exception as exc:
                logger.warning("User column migration skipped (%s): %s", stmt, exc)

        # Ensure unique index on username exists cleanly (supports NULLs in both PG & SQLite)
        try:
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username_unique "
                        "ON users (username)"
                    )
                )
        except Exception as exc:
            logger.debug("Index creation note on users.username: %s", exc)

    # On PostgreSQL, ensure events.ck_events_status allows 'active' alongside 'upcoming' and 'closed'
    if not is_sqlite and "events" in existing_tables:
        try:
            with engine.begin() as conn:
                conn.execute(
                    text("ALTER TABLE events DROP CONSTRAINT IF EXISTS ck_events_status")
                )
                conn.execute(
                    text(
                        "ALTER TABLE events ADD CONSTRAINT ck_events_status "
                        "CHECK (status IN ('active', 'upcoming', 'closed'))"
                    )
                )
        except Exception as exc:
            logger.warning("PostgreSQL ck_events_status update skipped: %s", exc)
