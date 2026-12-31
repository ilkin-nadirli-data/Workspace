import logging
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

logger = logging.getLogger("fifsspace.migrations")


def _migrate_sqlite_events_check_constraint_if_needed(engine: Engine) -> None:
    """
    If a pre-existing local SQLite `events` table has an old CHECK constraint
    that lacks 'approved'/'pending'/'rejected', rebuild it safely preserving all rows.
    """
    try:
        with engine.connect() as conn:
            row = conn.execute(
                text(
                    "SELECT sql FROM sqlite_master WHERE type='table' AND name='events'"
                )
            ).fetchone()
            if not row or not row[0]:
                return
            ddl = row[0]
            if "'approved'" in ddl and "'pending'" in ddl:
                return

        with engine.begin() as conn:
            conn.execute(text("PRAGMA foreign_keys=OFF"))
            conn.execute(
                text(
                    """
                    CREATE TABLE events_new (
                        id INTEGER NOT NULL PRIMARY KEY,
                        title VARCHAR(255) NOT NULL,
                        description TEXT NOT NULL,
                        category VARCHAR(120) NOT NULL,
                        required_skills TEXT,
                        date VARCHAR(120) NOT NULL,
                        start_time VARCHAR(30),
                        end_time VARCHAR(30),
                        format VARCHAR(50),
                        location VARCHAR(255) NOT NULL,
                        registration_deadline VARCHAR(60),
                        organizer VARCHAR(200) NOT NULL,
                        button_text VARCHAR(80) DEFAULT 'İştirak et' NOT NULL,
                        status VARCHAR(30) DEFAULT 'approved' NOT NULL,
                        image_url VARCHAR(500),
                        max_participants INTEGER,
                        created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                        created_at DATETIME NOT NULL,
                        CONSTRAINT ck_events_max_participants CHECK (max_participants IS NULL OR max_participants > 0),
                        CONSTRAINT ck_events_status CHECK (status IN ('approved', 'pending', 'rejected', 'active', 'upcoming', 'closed'))
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    INSERT INTO events_new (
                        id, title, description, category, required_skills, date,
                        start_time, end_time, format, location, registration_deadline,
                        organizer, button_text, status, image_url, max_participants,
                        created_by_id, created_at
                    )
                    SELECT
                        id, title, description, category, required_skills, date,
                        start_time, end_time, format, location, registration_deadline,
                        organizer, button_text,
                        CASE WHEN status IN ('active', 'upcoming') THEN 'approved' ELSE status END,
                        image_url, max_participants, created_by_id, created_at
                    FROM events
                    """
                )
            )
            conn.execute(text("DROP TABLE events"))
            conn.execute(text("ALTER TABLE events_new RENAME TO events"))
            conn.execute(text("PRAGMA foreign_keys=ON"))
    except Exception as exc:
        logger.warning("SQLite events check-constraint rebuild skipped: %s", exc)


def run_safe_migrations(engine: Engine, is_sqlite: bool) -> None:
    """
    Idempotently apply schema additions to pre-existing PostgreSQL (Supabase)
    or SQLite databases without dropping or corrupting existing rows.
    """
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    bool_false = "0" if is_sqlite else "FALSE"
    ts_type = "DATETIME" if is_sqlite else "TIMESTAMPTZ"

    if "users" in existing_tables:
        user_cols = {col["name"] for col in inspector.get_columns("users")}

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

    if "applications" in existing_tables:
        app_cols = {col["name"] for col in inspector.get_columns("applications")}
        if "updated_at" not in app_cols:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            f"ALTER TABLE applications ADD COLUMN updated_at {ts_type} "
                            "DEFAULT CURRENT_TIMESTAMP"
                        )
                    )
            except Exception as exc:
                logger.warning("applications.updated_at migration skipped: %s", exc)

        try:
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "CREATE UNIQUE INDEX IF NOT EXISTS ix_applications_skill_applicant_unique "
                        "ON applications (skill_id, applicant_id)"
                    )
                )
        except Exception as exc:
            logger.debug("Index note on applications: %s", exc)

    if "notifications" in existing_tables:
        notif_cols = {col["name"] for col in inspector.get_columns("notifications")}
        if "link" not in notif_cols:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text("ALTER TABLE notifications ADD COLUMN link VARCHAR(255)")
                    )
            except Exception as exc:
                logger.warning("notifications.link migration skipped: %s", exc)
        if "is_read" not in notif_cols:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            f"ALTER TABLE notifications ADD COLUMN is_read BOOLEAN "
                            f"NOT NULL DEFAULT {bool_false}"
                        )
                    )
            except Exception as exc:
                logger.warning("notifications.is_read migration skipped: %s", exc)

    # Event Approval Workflow migrations (status + created_by_id + check constraint)
    if "events" in existing_tables:
        event_cols = {col["name"] for col in inspector.get_columns("events")}
        if "status" not in event_cols:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE events ADD COLUMN status VARCHAR(30) "
                            "NOT NULL DEFAULT 'approved'"
                        )
                    )
            except Exception as exc:
                logger.warning("events.status migration skipped: %s", exc)

        if "created_by_id" not in event_cols:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE events ADD COLUMN created_by_id INTEGER "
                            "REFERENCES users(id) ON DELETE SET NULL"
                        )
                    )
            except Exception as exc:
                logger.warning("events.created_by_id migration skipped: %s", exc)

        if is_sqlite:
            _migrate_sqlite_events_check_constraint_if_needed(engine)
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            "UPDATE events SET status = 'approved' "
                            "WHERE status IN ('active', 'upcoming')"
                        )
                    )
            except Exception as exc:
                logger.warning("SQLite events status normalization skipped: %s", exc)
        else:
            try:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE events DROP CONSTRAINT IF EXISTS ck_events_status"
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE events SET status = 'approved' "
                            "WHERE status IN ('active', 'upcoming')"
                        )
                    )
                    conn.execute(
                        text(
                            "ALTER TABLE events ALTER COLUMN status SET DEFAULT 'approved'"
                        )
                    )
                    conn.execute(
                        text(
                            "ALTER TABLE events ADD CONSTRAINT ck_events_status "
                            "CHECK (status IN ('approved', 'pending', 'rejected', 'active', 'upcoming', 'closed'))"
                        )
                    )
            except Exception as exc:
                logger.warning("PostgreSQL events approval migration skipped: %s", exc)

    # Performance indexes on frequently filtered/sorted columns
    index_statements = [
        ("users", "CREATE INDEX IF NOT EXISTS ix_users_created_at ON users (created_at)"),
        ("skills", "CREATE INDEX IF NOT EXISTS ix_skills_status ON skills (status)"),
        ("skills", "CREATE INDEX IF NOT EXISTS ix_skills_category ON skills (category)"),
        ("skills", "CREATE INDEX IF NOT EXISTS ix_skills_user_id ON skills (user_id)"),
        ("skills", "CREATE INDEX IF NOT EXISTS ix_skills_created_at ON skills (created_at)"),
        ("skills", "CREATE INDEX IF NOT EXISTS ix_skills_status_created_at ON skills (status, created_at)"),
        ("events", "CREATE INDEX IF NOT EXISTS ix_events_status ON events (status)"),
        ("events", "CREATE INDEX IF NOT EXISTS ix_events_category ON events (category)"),
        ("events", "CREATE INDEX IF NOT EXISTS ix_events_date ON events (date)"),
        ("events", "CREATE INDEX IF NOT EXISTS ix_events_created_by_id ON events (created_by_id)"),
        ("events", "CREATE INDEX IF NOT EXISTS ix_events_created_at ON events (created_at)"),
        ("event_registrations", "CREATE INDEX IF NOT EXISTS ix_event_registrations_user_id ON event_registrations (user_id)"),
        ("event_registrations", "CREATE INDEX IF NOT EXISTS ix_event_registrations_event_id ON event_registrations (event_id)"),
        ("event_registrations", "CREATE INDEX IF NOT EXISTS ix_event_registrations_created_at ON event_registrations (created_at)"),
        ("applications", "CREATE INDEX IF NOT EXISTS ix_applications_skill_id ON applications (skill_id)"),
        ("applications", "CREATE INDEX IF NOT EXISTS ix_applications_applicant_id ON applications (applicant_id)"),
        ("applications", "CREATE INDEX IF NOT EXISTS ix_applications_status ON applications (status)"),
        ("applications", "CREATE INDEX IF NOT EXISTS ix_applications_created_at ON applications (created_at)"),
        ("notifications", "CREATE INDEX IF NOT EXISTS ix_notifications_user_id ON notifications (user_id)"),
        ("notifications", "CREATE INDEX IF NOT EXISTS ix_notifications_is_read ON notifications (is_read)"),
        ("notifications", "CREATE INDEX IF NOT EXISTS ix_notifications_created_at ON notifications (created_at)"),
        ("notifications", "CREATE INDEX IF NOT EXISTS ix_notifications_user_unread ON notifications (user_id, is_read)"),
    ]

    refreshed_tables = set(inspect(engine).get_table_names())
    for tbl_name, idx_sql in index_statements:
        if tbl_name in refreshed_tables:
            try:
                with engine.begin() as conn:
                    conn.execute(text(idx_sql))
            except Exception as exc:
                logger.debug("Index creation note (%s): %s", idx_sql, exc)
