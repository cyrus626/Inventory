from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Warehouse
from app.schemas.warehouse import WarehouseCreate, WarehouseUpdate
from app.services.base import apply_update, commit, get_or_404

NAME_TAKEN = "A warehouse with this name already exists"


def list_warehouses(db: Session, only_active: bool = False) -> list[Warehouse]:
    stmt = select(Warehouse).order_by(Warehouse.name)
    if only_active:
        stmt = stmt.where(Warehouse.is_active.is_(True))
    return list(db.scalars(stmt))


def get_warehouse(db: Session, warehouse_id: int) -> Warehouse:
    return get_or_404(db, Warehouse, warehouse_id, "Warehouse")


def create_warehouse(db: Session, data: WarehouseCreate) -> Warehouse:
    warehouse = Warehouse(**data.model_dump())
    db.add(warehouse)
    commit(db, NAME_TAKEN)
    db.refresh(warehouse)
    return warehouse


def update_warehouse(db: Session, warehouse_id: int, data: WarehouseUpdate) -> Warehouse:
    warehouse = get_warehouse(db, warehouse_id)
    apply_update(warehouse, data, nullable=frozenset({"address"}))
    commit(db, NAME_TAKEN)
    db.refresh(warehouse)
    return warehouse