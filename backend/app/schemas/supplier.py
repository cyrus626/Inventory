from pydantic import EmailStr, Field

from app.schemas.common import InputModel, ORMModel


class SupplierCreate(InputModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=255)


class SupplierUpdate(InputModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None


class SupplierRead(ORMModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    address: str | None
    is_active: bool