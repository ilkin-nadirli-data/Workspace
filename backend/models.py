from datetime import datetime, timezone
from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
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
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", back_populates="event_registrations")
    event = relationship("Event", back_populates="registrations")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    faculty = Column(String(200), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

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
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner = relationship("User", back_populates="skills")


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint(
            "max_participants IS NULL OR max_participants > 0",
            name="ck_events_max_participants",
        ),
        CheckConstraint(
            "status IN ('upcoming', 'closed')",
            name="ck_events_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    category = Column(String(120), nullable=False, index=True)
    required_skills = Column(Text, nullable=True)  # JSON-encoded list[str]
    date = Column(String(120), nullable=False)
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
        default="upcoming",
        server_default="upcoming",
        index=True,
    )
    image_url = Column(String(500), nullable=True)
    max_participants = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    registrations = relationship(
        "EventRegistration",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
