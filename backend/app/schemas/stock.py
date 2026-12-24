from datetime import datetime

from pydantic import Field, model_validator

from app.models.enums import MovementType
from app.schemas.common import InputModel, ORMModel
from app.schemas.product import ProductBrief
from app.schemas.user import UserBrief
from app.schemas.warehouse import WarehouseRead


class StockReceive(InputModel):
    """Goods coming in (e.g. from a supplier)."""
    product_id: int
    warehouse_id: int
    quantity: int = Field(gt=0)
    reference: str | None = Field(default=None, max_length=100)
    note: str | None = Field(default=None, max_length=255)


class StockIssue(InputModel):
    """Goods going out (sold, used, issued)."""
    product_id: int
    warehouse_id: int
    quantity: int = Field(gt=0)
    reference: str | None = Field(default=None, max_length=100)
    note: str | None = Field(default=None, max_length=255)


class StockAdjust(InputModel):
    """Stock-take correction: you say what you counted, the service works out the difference."""
    product_id: int
    warehouse_id: int
    counted_quantity: int = Field(ge=0)
    note: str = Field(min_length=3, max_length=255)  # a reason is mandatory


class StockTransfer(InputModel):
    product_id: int
    from_warehouse_id: int
    to_warehouse_id: int
    quantity: int = Field(gt=0)
    note: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def warehouses_must_differ(self):
        if self.from_warehouse_id == self.to_warehouse_id:
            raise ValueError("Source and destination warehouse must be different")
        return self


class StockLevelRead(ORMModel):
    id: int
    quantity: int
    product: ProductBrief
    warehouse: WarehouseRead


class StockMovementRead(ORMModel):
    id: int
    movement_type: MovementType
    quantity_change: int
    reference: str | None
    note: str | None
    created_at: datetime
    product_id: int
    warehouse_id: int
    performed_by_id: int
    product: ProductBrief
    warehouse: WarehouseRead
    performed_by: UserBrief

class LowStockRead(ORMModel):
    product: ProductBrief
    total_quantity: int
    reorder_level: int