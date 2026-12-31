import json
from datetime import datetime
from typing import List, Literal, Optional, Union
from pydantic import BaseModel, ConfigDict, Field, field_validator


def parse_skills_list(value) -> List[str]:
    if value is None:
        return []
    if isinstance(value, list):
        return [str(v).strip() for v in value if str(v).strip()]
    if isinstance(value, str):
        raw = value.strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(v).strip() for v in parsed if str(v).strip()]
            except json.JSONDecodeError:
                pass
        return [part.strip() for part in raw.split(",") if part.strip()]
    return []


# --- Auth & User Schemas ---

class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    faculty: str = Field(..., min_length=2, max_length=200)


class UserLogin(BaseModel):
    email: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    username: Optional[str] = None
    faculty: str
    role: str = "student"
    is_admin: bool = False
    is_blocked: bool = False
    last_login_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Skill Schemas ---

class SkillAuthor(BaseModel):
    id: int
    full_name: str
    email: str
    faculty: str

    model_config = ConfigDict(from_attributes=True)


class SkillCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    category: str = Field(..., min_length=2, max_length=120)
    required_skills: List[str] = Field(default_factory=list)
    work_format: Optional[str] = Field(default=None, max_length=50)
    location: Optional[str] = Field(default=None, max_length=255)
    commitment: Optional[str] = Field(default=None, max_length=150)
    button_text: str = Field(default="Müraciət et", max_length=80)
    price: Optional[Union[str, float, int]] = "Razılaşma yolu ilə"
    contact_info: str = Field(..., min_length=3, max_length=255)
    status: Literal["active", "closed"] = "active"

    @field_validator("required_skills", mode="before")
    @classmethod
    def validate_req_skills(cls, value):
        return parse_skills_list(value)

    @field_validator("price", mode="before")
    @classmethod
    def normalize_price(cls, value):
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Razılaşma yolu ilə"
        return str(value).strip()


class SkillUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=255)
    description: Optional[str] = Field(default=None, min_length=5)
    category: Optional[str] = Field(default=None, min_length=2, max_length=120)
    required_skills: Optional[List[str]] = None
    work_format: Optional[str] = Field(default=None, max_length=50)
    location: Optional[str] = Field(default=None, max_length=255)
    commitment: Optional[str] = Field(default=None, max_length=150)
    button_text: Optional[str] = Field(default=None, max_length=80)
    price: Optional[Union[str, float, int]] = None
    contact_info: Optional[str] = Field(default=None, min_length=3, max_length=255)
    status: Optional[Literal["active", "closed"]] = None

    @field_validator("required_skills", mode="before")
    @classmethod
    def validate_optional_req_skills(cls, value):
        if value is None:
            return None
        return parse_skills_list(value)

    @field_validator("price", mode="before")
    @classmethod
    def normalize_optional_price(cls, value):
        if value is None:
            return None
        return str(value).strip()


class SkillResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    required_skills: List[str] = Field(default_factory=list)
    work_format: Optional[str] = None
    location: Optional[str] = None
    commitment: Optional[str] = None
    button_text: str = "Müraciət et"
    price: Optional[str] = None
    contact_info: str
    status: str = "active"
    user_id: int
    created_at: datetime
    author: SkillAuthor = Field(..., validation_alias="owner")

    @field_validator("required_skills", mode="before")
    @classmethod
    def deserialize_req_skills(cls, value):
        return parse_skills_list(value)

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class PaginatedSkillsResponse(BaseModel):
    items: List[SkillResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# --- Event Schemas ---

EventStatusLiteral = Literal[
    "approved", "pending", "rejected", "active", "upcoming", "closed"
]


class EventSubmitterBrief(BaseModel):
    id: int
    full_name: str
    email: str
    faculty: str

    model_config = ConfigDict(from_attributes=True)


class EventCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    category: str = Field(..., min_length=2, max_length=120)
    required_skills: List[str] = Field(default_factory=list)
    date: str = Field(..., min_length=2, max_length=120)
    start_time: Optional[str] = Field(default=None, max_length=30)
    end_time: Optional[str] = Field(default=None, max_length=30)
    format: Optional[str] = Field(default="Əyani", max_length=50)
    location: str = Field(..., min_length=2, max_length=255)
    registration_deadline: Optional[str] = Field(default=None, max_length=60)
    organizer: str = Field(..., min_length=2, max_length=200)
    button_text: str = Field(default="İştirak et", max_length=80)
    status: Optional[EventStatusLiteral] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    max_participants: Optional[int] = Field(default=None, ge=1)

    @field_validator("required_skills", mode="before")
    @classmethod
    def validate_event_skills(cls, value):
        return parse_skills_list(value)


class EventUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=255)
    description: Optional[str] = Field(default=None, min_length=5)
    category: Optional[str] = Field(default=None, min_length=2, max_length=120)
    required_skills: Optional[List[str]] = None
    date: Optional[str] = Field(default=None, min_length=2, max_length=120)
    start_time: Optional[str] = Field(default=None, max_length=30)
    end_time: Optional[str] = Field(default=None, max_length=30)
    format: Optional[str] = Field(default=None, max_length=50)
    location: Optional[str] = Field(default=None, min_length=2, max_length=255)
    registration_deadline: Optional[str] = Field(default=None, max_length=60)
    organizer: Optional[str] = Field(default=None, min_length=2, max_length=200)
    button_text: Optional[str] = Field(default=None, max_length=80)
    status: Optional[EventStatusLiteral] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    max_participants: Optional[int] = Field(default=None, ge=1)

    @field_validator("required_skills", mode="before")
    @classmethod
    def validate_optional_event_skills(cls, value):
        if value is None:
            return None
        return parse_skills_list(value)


class EventReviewPayload(BaseModel):
    action: Literal["approve", "reject"]


class EventResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    required_skills: List[str] = Field(default_factory=list)
    date: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    format: Optional[str] = None
    location: str
    registration_deadline: Optional[str] = None
    organizer: str
    button_text: str = "İştirak et"
    status: str = "approved"
    image_url: Optional[str] = None
    max_participants: Optional[int] = None
    created_by_id: Optional[int] = None
    submitter: Optional[EventSubmitterBrief] = None
    created_at: datetime
    registrations_count: int = 0
    message: Optional[str] = None

    @field_validator("required_skills", mode="before")
    @classmethod
    def deserialize_event_skills(cls, value):
        return parse_skills_list(value)

    model_config = ConfigDict(from_attributes=True)


class PaginatedEventsResponse(BaseModel):
    items: List[EventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EventRegistrationResponse(BaseModel):
    message: str
    event_id: int
    user_id: int
    created_at: datetime


class UserRegisteredEventItem(BaseModel):
    registration_id: int
    registered_at: datetime
    event: EventResponse


# --- Stage 2: Skill Applications & Notifications Schemas ---

class ApplicationCreate(BaseModel):
    message: Optional[str] = Field(default=None, max_length=1000)


class ApplicationStatusUpdate(BaseModel):
    status: Literal["accepted", "rejected"]


class ApplicantBrief(BaseModel):
    id: int
    full_name: str
    email: str
    faculty: str

    model_config = ConfigDict(from_attributes=True)


class ApplicationSkillBrief(BaseModel):
    id: int
    title: str
    category: str
    status: str
    contact_info: str
    user_id: int

    model_config = ConfigDict(from_attributes=True)


class OutgoingApplicationResponse(BaseModel):
    id: int
    skill_id: int
    applicant_id: int
    message: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    skill_title: str
    skill_category: str
    skill_status: str
    skill_contact_info: Optional[str] = None
    skill_owner_name: Optional[str] = None


class IncomingApplicationResponse(BaseModel):
    id: int
    skill_id: int
    applicant_id: int
    message: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    skill_title: str
    skill_category: str
    applicant: ApplicantBrief


class NotificationResponse(BaseModel):
    id: int
    user_id: int
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool = False
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationListResponse(BaseModel):
    unread_count: int
    notifications: List[NotificationResponse]


# --- Admin Dashboard Schemas ---

class StatusTogglePayload(BaseModel):
    status: Optional[Literal["active", "closed"]] = None


class AdminUserItem(BaseModel):
    id: int
    full_name: str
    email: str
    faculty: str
    role: str = "student"
    is_blocked: bool = False
    skills_count: int = 0
    registrations_count: int = 0
    last_login_at: Optional[datetime] = None
    created_at: datetime


class AdminAccountStatusItem(BaseModel):
    id: int
    username: str
    role: str
    is_blocked: bool = False
    is_configured: bool = True
    last_login_at: Optional[datetime] = None
    created_at: datetime
    actions_count: int = 0
    last_action: Optional[str] = None
    last_action_at: Optional[datetime] = None


class AuditLogResponse(BaseModel):
    id: int
    admin_id: Optional[int] = None
    admin_username: str
    admin_role: str
    action: str
    target_type: str
    target_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AnalyticsTimeSeriesPoint(BaseModel):
    date: str
    label: str
    users: int = 0
    skills: int = 0
    events: int = 0
    registrations: int = 0


class CategoryCountItem(BaseModel):
    category: str
    count: int


class AdminAnalyticsResponse(BaseModel):
    kpis: dict
    timeseries: List[AnalyticsTimeSeriesPoint]
    skill_categories: List[CategoryCountItem]
    event_categories: List[CategoryCountItem]
