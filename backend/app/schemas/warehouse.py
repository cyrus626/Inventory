from pydantic import Field

from app.schemas.common import InputModel, ORMModel

class WarehouseCreate(InputModel):
    name: str = Field(min_length=2, max_length=100)
    address: str | None = Field(default=None, max_length=255)
    is_sales_point: bool = True

class WarehouseUpdate(InputModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    address: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    is_sales_point: bool | None = None

class WarehouseRead(ORMModel):
    id: int
    name: str
    address: str | None
    is_active: bool
    is_sales_point: bool