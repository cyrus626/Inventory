from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Supplier
from app.schemas.supplier import SupplierCreate, SupplierUpdate
from app.services.base import apply_update, commit, get_or_404


def list_suppliers(db: Session, only_active: bool = False) -> list[Supplier]:
    stmt = select(Supplier).order_by(Supplier.name)
    if only_active:
        stmt = stmt.where(Supplier.is_active.is_(True))
    return list(db.scalars(stmt))


def get_supplier(db: Session, supplier_id: int) -> Supplier:
    return get_or_404(db, Supplier, supplier_id, "Supplier")


def create_supplier(db: Session, data: SupplierCreate) -> Supplier:
    supplier = Supplier(**data.model_dump())
    db.add(supplier)
    commit(db, "Could not create supplier")
    db.refresh(supplier)
    return supplier


def update_supplier(db: Session, supplier_id: int, data: SupplierUpdate) -> Supplier:
    supplier = get_supplier(db, supplier_id)
    apply_update(supplier, data, nullable=frozenset({"email", "phone", "address"}))
    commit(db, "Could not update supplier")
    db.refresh(supplier)
    return supplier


def delete_supplier(db: Session, supplier_id: int) -> None:
    supplier = get_supplier(db, supplier_id)
    db.delete(supplier)  # products keep existing; their supplier becomes empty
    commit(db, "Could not delete supplier")