from datetime import datetime
from decimal import Decimal

from pydantic import Field

from app.schemas.category import CategoryRead
from app.schemas.common import InputModel, ORMModel
from app.schemas.supplier import SupplierRead

Money = Decimal  # we constrain it with Field(...) below


class ProductCreate(InputModel):
    sku: str = Field(min_length=2, max_length=50)
    barcode: str | None = Field(default=None, max_length=50)
    name: str = Field(min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=500)
    unit: str = Field(default="pcs", max_length=20)
    cost_price: Money = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    selling_price: Money = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    reorder_level: int = Field(default=0, ge=0)
    category_id: int
    supplier_id: int | None = None


class ProductUpdate(InputModel):
    sku: str | None = Field(default=None, min_length=2, max_length=50)
    barcode: str | None = Field(default=None, max_length=50)
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=500)
    unit: str | None = Field(default=None, max_length=20)
    cost_price: Money | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    selling_price: Money | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    reorder_level: int | None = Field(default=None, ge=0)
    category_id: int | None = None
    supplier_id: int | None = None
    is_active: bool | None = None


class ProductBrief(ORMModel):
    id: int
    sku: str
    name: str
    unit: str


class ProductRead(ORMModel):
    id: int
    sku: str
    barcode: str | None
    name: str
    description: str | None
    unit: str
    cost_price: Decimal
    selling_price: Decimal
    reorder_level: int
    is_active: bool
    category: CategoryRead
    supplier: SupplierRead | None
    created_at: datetime
    updated_at: datetime