from datetime import datetime
from decimal import Decimal

from pydantic import Field, model_validator

from app.models.enums import PaymentMethod, SaleStatus
from app.schemas.common import InputModel, ORMModel
from app.schemas.customer import CustomerBrief
from app.schemas.product import ProductBrief
from app.schemas.user import UserBrief
from app.schemas.warehouse import WarehouseRead

class SaleItemCreate(InputModel):
    product_id: int
    quantity: int = Field(gt=0)

class SaleCreate(InputModel):
    warehouse_id: int  # the place the stock is sold from
    customer_id: int | None = None  # empty means a walk-in customer
    payment_method: PaymentMethod = PaymentMethod.CASH
    discount: Decimal = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    note: str | None = Field(default=None, max_length=255)
    items: list[SaleItemCreate] = Field(min_length=1, max_length=100)

    @model_validator(mode="after")
    def products_must_be_unique(self):
        ids = [item.product_id for item in self.items]
        if len(ids) != len(set(ids)):
            raise ValueError("Each product can appear only once; change its quantity instead")
        return self

class SaleVoid(InputModel):
    reason: str = Field(min_length=3, max_length=255)

class SaleItemRead(ORMModel):
    id: int
    product: ProductBrief
    quantity: int
    unit_price: Decimal
    unit_cost: Decimal | None  # managers only
    line_total: Decimal

class SaleSummary(ORMModel):
    """One row in the sales list."""

    id: int
    receipt_number: str
    status: SaleStatus
    payment_method: PaymentMethod
    subtotal: Decimal
    discount: Decimal
    total: Decimal
    created_at: datetime
    customer: CustomerBrief | None
    warehouse: WarehouseRead
    sold_by: UserBrief

class SaleRead(SaleSummary):
    """A full sale, with its items."""

    note: str | None
    voided_at: datetime | None
    void_reason: str | None
    voided_by: UserBrief | None
    items: list[SaleItemRead]
    total_cost: Decimal | None  # managers only
    profit: Decimal | None  # managers only