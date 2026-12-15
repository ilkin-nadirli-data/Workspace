from datetime import datetime
from typing import Optional, Union
from pydantic import BaseModel, ConfigDict, Field, field_validator


# --- Auth & User Schemas ---

class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    faculty: str = Field(..., min_length=2, max_length=200)


class UserLogin(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    faculty: str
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
    price: Optional[Union[str, float, int]] = "Razılaşma yolu ilə"
    contact_info: str = Field(..., min_length=3, max_length=255)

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
    price: Optional[Union[str, float, int]] = None
    contact_info: Optional[str] = Field(default=None, min_length=3, max_length=255)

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
    price: Optional[str] = None
    contact_info: str
    user_id: int
    created_at: datetime
    author: SkillAuthor = Field(..., validation_alias="owner")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# --- Event Schemas ---

class EventCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    category: str = Field(..., min_length=2, max_length=120)
    date: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=255)
    organizer: str = Field(..., min_length=2, max_length=200)
    image_url: Optional[str] = Field(default=None, max_length=500)


class EventResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    date: str
    location: str
    organizer: str
    image_url: Optional[str] = None
    created_at: datetime
    registrations_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class EventRegistrationResponse(BaseModel):
    message: str
    event_id: int
    user_id: int
    created_at: datetime
