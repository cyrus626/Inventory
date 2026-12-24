from datetime import datetime
from decimal import Decimal

from pydantic import EmailStr, Field

from app.schemas.common import InputModel, ORMModel

class CustomerCreate(InputModel):
    name: str = Field(min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=500)

class CustomerUpdate(InputModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None

class CustomerBrief(ORMModel):
    id: int
    name: str
    phone: str | None

class CustomerRead(ORMModel):
    id: int
    name: str
    phone: str | None
    email: str | None
    address: str | None
    notes: str | None
    is_active: bool
    created_at: datetime

class CustomerDetail(CustomerRead):
    sales_count: int
    total_spent: Decimal
    last_purchase_at: datetime | None