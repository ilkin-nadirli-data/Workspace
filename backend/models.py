from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    false as sa_false,
)
from sqlalchemy.orm import relationship

from database import Base


def utc_now():
    return datetime.now(timezone.utc)


class EventRegistration(Base):
    __tablename__ = "event_registrations"
    __table_args__ = (
        UniqueConstraint("user_id", "event_id", name="uq_user_event_registration"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_id = Column(
        Integer,
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    user = relationship("User", back_populates="event_registrations")
    event = relationship("Event", back_populates="registrations")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    faculty = Column(String(200), nullable=False)
    role = Column(
        String(30),
        nullable=False,
        default="student",
        server_default="student",
        index=True,
    )
    is_admin = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default=sa_false(),
    )
    is_blocked = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default=sa_false(),
    )
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    skills = relationship(
        "Skill",
        back_populates="owner",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    event_registrations = relationship(
        "EventRegistration",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    applications = relationship(
        "Application",
        back_populates="applicant",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    notifications = relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    created_events = relationship(
        "Event",
        back_populates="creator",
        passive_deletes=True,
    )
    audit_logs = relationship(
        "AuditLog",
        back_populates="admin",
        passive_deletes=True,
    )


class Skill(Base):
    __tablename__ = "skills"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'closed')", name="ck_skills_status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    category = Column(String(120), nullable=False, index=True)
    required_skills = Column(Text, nullable=True)  # JSON-encoded list[str]
    work_format = Column(String(50), nullable=True)  # Əyani / Onlayn / Hibrid
    location = Column(String(255), nullable=True)
    commitment = Column(String(150), nullable=True)
    button_text = Column(
        String(80), nullable=False, default="Müraciət et", server_default="Müraciət et"
    )
    price = Column(String(100), nullable=True, default="Razılaşma yolu ilə")
    contact_info = Column(String(255), nullable=False)
    status = Column(
        String(20),
        nullable=False,
        default="active",
        server_default="active",
        index=True,
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    owner = relationship("User", back_populates="skills")
    applications = relationship(
        "Application",
        back_populates="skill",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint(
            "skill_id", "applicant_id", name="uq_skill_applicant_application"
        ),
        CheckConstraint(
            "status IN ('pending', 'accepted', 'rejected')",
            name="ck_applications_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    skill_id = Column(
        Integer,
        ForeignKey("skills.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    applicant_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    message = Column(Text, nullable=True)
    status = Column(
        String(20),
        nullable=False,
        default="pending",
        server_default="pending",
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now,
        nullable=False,
    )

    skill = relationship("Skill", back_populates="applications")
    applicant = relationship("User", back_populates="applications")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type = Column(String(50), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    link = Column(String(255), nullable=True)
    is_read = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default=sa_false(),
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    user = relationship("User", back_populates="notifications")


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint(
            "max_participants IS NULL OR max_participants > 0",
            name="ck_events_max_participants",
        ),
        CheckConstraint(
            "status IN ('approved', 'pending', 'rejected', 'active', 'upcoming', 'closed')",
            name="ck_events_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    category = Column(String(120), nullable=False, index=True)
    required_skills = Column(Text, nullable=True)  # JSON-encoded list[str]
    date = Column(String(120), nullable=False, index=True)
    start_time = Column(String(30), nullable=True)
    end_time = Column(String(30), nullable=True)
    format = Column(String(50), nullable=True, default="Əyani")
    location = Column(String(255), nullable=False)
    registration_deadline = Column(String(60), nullable=True)
    organizer = Column(String(200), nullable=False)
    button_text = Column(
        String(80), nullable=False, default="İştirak et", server_default="İştirak et"
    )
    status = Column(
        String(30),
        nullable=False,
        default="approved",
        server_default="approved",
        index=True,
    )
    image_url = Column(String(500), nullable=True)
    max_participants = Column(Integer, nullable=True)
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    creator = relationship(
        "User", back_populates="created_events", foreign_keys=[created_by_id]
    )
    registrations = relationship(
        "EventRegistration",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    admin_username = Column(String(150), nullable=False, index=True)
    admin_role = Column(String(30), nullable=False, default="admin")
    action = Column(String(100), nullable=False, index=True)
    target_type = Column(String(50), nullable=False, index=True)
    target_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )

    admin = relationship("User", back_populates="audit_logs")
