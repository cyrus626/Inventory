import uuid
from contextlib import contextmanager
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import BusinessRuleError, ConflictError, InsufficientStockError
from app.models import MovementType, Product, StockLevel, StockMovement, User, Warehouse
from app.schemas.stock import StockAdjust, StockIssue, StockReceive, StockTransfer
from app.services.base import commit, get_or_404

RETRY = "Stock was being updated by someone else, please try again"


# ---------- internal helpers ----------

@contextmanager
def _unit_of_work(db: Session):
    """Everything inside succeeds together, or nothing is saved."""
    try:
        yield
        commit(db, RETRY)
    except Exception:
        db.rollback()
        raise


def _check_active(db: Session, product_id: int, warehouse_id: int) -> None:
    product = get_or_404(db, Product, product_id, "Product")
    warehouse = get_or_404(db, Warehouse, warehouse_id, "Warehouse")
    if not product.is_active:
        raise BusinessRuleError(f"Product '{product.sku}' is inactive")
    if not warehouse.is_active:
        raise BusinessRuleError(f"Warehouse '{warehouse.name}' is inactive")


def _lock_level(db: Session, product_id: int, warehouse_id: int) -> StockLevel:
    """Get the stock row for this product and warehouse, locked until we commit.

    Creates the row (with quantity 0) the first time a product enters a warehouse.
    """
    stmt = (
        select(StockLevel)
        .where(
            StockLevel.product_id == product_id,
            StockLevel.warehouse_id == warehouse_id,
        )
        .with_for_update()
        # re-read the real value from the database, even if it was loaded earlier
        .execution_options(populate_existing=True)
    )
    level = db.scalars(stmt).first()
    if level is None:
        level = StockLevel(product_id=product_id, warehouse_id=warehouse_id, quantity=0)
        db.add(level)
        try:
            db.flush()
        except IntegrityError as exc:
            db.rollback()
            raise ConflictError(RETRY) from exc
    return level


def _apply_change(
    db: Session,
    user: User,
    product_id: int,
    warehouse_id: int,
    movement_type: MovementType,
    delta: int,
    reference: str | None,
    note: str | None,
) -> StockMovement:
    """The one place where stock actually changes. Does not commit."""
    level = _lock_level(db, product_id, warehouse_id)

    new_quantity = level.quantity + delta
    if new_quantity < 0:
        raise InsufficientStockError(
            f"Only {level.quantity} in stock, cannot remove {-delta}"
        )

    level.quantity = new_quantity
    movement = StockMovement(
        movement_type=movement_type,
        quantity_change=delta,
        reference=reference,
        note=note,
        product_id=product_id,
        warehouse_id=warehouse_id,
        performed_by_id=user.id,
    )
    db.add(movement)
    return movement


# ---------- actions ----------

def receive_stock(db: Session, user: User, data: StockReceive) -> StockMovement:
    with _unit_of_work(db):
        _check_active(db, data.product_id, data.warehouse_id)
        movement = _apply_change(
            db, user, data.product_id, data.warehouse_id,
            MovementType.IN, data.quantity, data.reference, data.note,
        )
    db.refresh(movement)
    return movement


def issue_stock(db: Session, user: User, data: StockIssue) -> StockMovement:
    with _unit_of_work(db):
        _check_active(db, data.product_id, data.warehouse_id)
        movement = _apply_change(
            db, user, data.product_id, data.warehouse_id,
            MovementType.OUT, -data.quantity, data.reference, data.note,
        )
    db.refresh(movement)
    return movement


def adjust_stock(db: Session, user: User, data: StockAdjust) -> StockMovement:
    """Stock-take correction: set the count to what was physically counted."""
    with _unit_of_work(db):
        _check_active(db, data.product_id, data.warehouse_id)
        level = _lock_level(db, data.product_id, data.warehouse_id)
        delta = data.counted_quantity - level.quantity
        if delta == 0:
            raise BusinessRuleError(
                "Counted quantity matches the current stock, nothing to adjust"
            )
        movement = _apply_change(
            db, user, data.product_id, data.warehouse_id,
            MovementType.ADJUSTMENT, delta, None, data.note,
        )
    db.refresh(movement)
    return movement


def transfer_stock(
    db: Session, user: User, data: StockTransfer
) -> tuple[StockMovement, StockMovement]:
    reference = f"TRF-{uuid.uuid4().hex[:8].upper()}"
    with _unit_of_work(db):
        _check_active(db, data.product_id, data.from_warehouse_id)
        _check_active(db, data.product_id, data.to_warehouse_id)

        # Always lock in the same order (lowest warehouse id first), so two
        # opposite transfers happening together can never deadlock each other.
        for warehouse_id in sorted({data.from_warehouse_id, data.to_warehouse_id}):
            _lock_level(db, data.product_id, warehouse_id)

        out_movement = _apply_change(
            db, user, data.product_id, data.from_warehouse_id,
            MovementType.TRANSFER_OUT, -data.quantity, reference, data.note,
        )
        in_movement = _apply_change(
            db, user, data.product_id, data.to_warehouse_id,
            MovementType.TRANSFER_IN, data.quantity, reference, data.note,
        )
    db.refresh(out_movement)
    db.refresh(in_movement)
    return out_movement, in_movement


# ---------- queries ----------

def list_stock_levels(
    db: Session,
    *,
    product_id: int | None = None,
    warehouse_id: int | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[StockLevel], int]:
    stmt = select(StockLevel)
    if product_id is not None:
        stmt = stmt.where(StockLevel.product_id == product_id)
    if warehouse_id is not None:
        stmt = stmt.where(StockLevel.warehouse_id == warehouse_id)

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    page = (
        stmt.options(joinedload(StockLevel.product), joinedload(StockLevel.warehouse))
        .order_by(StockLevel.id)
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(page)), total


def list_movements(
    db: Session,
    *,
    product_id: int | None = None,
    warehouse_id: int | None = None,
    movement_type: MovementType | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[StockMovement], int]:
    stmt = select(StockMovement)
    if product_id is not None:
        stmt = stmt.where(StockMovement.product_id == product_id)
    if warehouse_id is not None:
        stmt = stmt.where(StockMovement.warehouse_id == warehouse_id)
    if movement_type is not None:
        stmt = stmt.where(StockMovement.movement_type == movement_type)
    if date_from is not None:
        stmt = stmt.where(StockMovement.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(StockMovement.created_at <= date_to)

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    page = (
        stmt.options(
            joinedload(StockMovement.product),
            joinedload(StockMovement.warehouse),
            joinedload(StockMovement.performed_by),
        )
        .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        .offset(skip)
        .limit(limit)
    )    
    return list(db.scalars(page)), total


def low_stock(db: Session) -> list[tuple[Product, int]]:
    """Active products whose total stock (all warehouses) is at or below the reorder level."""
    total = func.coalesce(func.sum(StockLevel.quantity), 0)
    stmt = (
        select(Product, total)
        .outerjoin(StockLevel, StockLevel.product_id == Product.id)
        .where(Product.is_active.is_(True), Product.reorder_level > 0)
        .group_by(Product.id)
        .having(total <= Product.reorder_level)
        .order_by(total, Product.name)
    )
    return [(product, int(qty)) for product, qty in db.execute(stmt)]

# ---------- for other services ----------
# A sale changes stock inside its own all-or-nothing transaction, so it needs these.
unit_of_work = _unit_of_work
record_movement = _apply_change