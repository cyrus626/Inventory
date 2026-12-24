from datetime import datetime

from pydantic import EmailStr, Field

from app.models.enums import UserRole
from app.schemas.common import InputModel, ORMModel


class UserCreate(InputModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.STAFF


class UserUpdate(InputModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    email: EmailStr | None = None
    role: UserRole | None = None
    is_active: bool | None = None


class PasswordChange(InputModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class PasswordReset(InputModel):
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdate(InputModel):
    full_name: str = Field(min_length=2, max_length=100)


class UserRead(ORMModel):
    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime


class Token(ORMModel):
    access_token: str
    token_type: str = "bearer"


class UserBrief(ORMModel):
    id: int
    full_name: str