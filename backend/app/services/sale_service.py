import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.exceptions import BusinessRuleError, InsufficientStockError
from app.models import (
    Customer,
    MovementType,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
    User,
    Warehouse,
)
from app.schemas.sale import SaleCreate, SaleVoid
from app.services import stock_service
from app.services.base import get_or_404

ZERO = Decimal("0.00")

def _load_options():
    return (
        joinedload(Sale.customer),
        joinedload(Sale.warehouse),
        joinedload(Sale.sold_by),
        joinedload(Sale.voided_by),
        selectinload(Sale.items).joinedload(SaleItem.product),
    )

def get_sale(db: Session, sale_id: int) -> Sale:
    stmt = select(Sale).options(*_load_options()).where(Sale.id == sale_id)
    sale = db.scalars(stmt).first()
    if sale is None:
        from app.core.exceptions import NotFoundError

        raise NotFoundError(f"Sale with id {sale_id} not found")
    return sale

def list_sales(
    db: Session,
    *,
    warehouse_id: int | None = None,
    customer_id: int | None = None,
    status: SaleStatus | None = None,
    search: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[Sale], int]:
    stmt = select(Sale)
    if warehouse_id is not None:
        stmt = stmt.where(Sale.warehouse_id == warehouse_id)
    if customer_id is not None:
        stmt = stmt.where(Sale.customer_id == customer_id)
    if status is not None:
        stmt = stmt.where(Sale.status == status)
    if search:
        stmt = stmt.where(Sale.receipt_number.ilike(f"%{search.strip()}%"))
    if date_from is not None:
        stmt = stmt.where(Sale.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Sale.created_at <= date_to)

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    page = (
        stmt.options(
            joinedload(Sale.customer),
            joinedload(Sale.warehouse),
            joinedload(Sale.sold_by),
        )
        .order_by(Sale.created_at.desc(), Sale.id.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(page)), total

def create_sale(db: Session, user: User, data: SaleCreate) -> Sale:
    with stock_service.unit_of_work(db):
        warehouse = get_or_404(db, Warehouse, data.warehouse_id, "Warehouse")
        if not warehouse.is_active:
            raise BusinessRuleError(f"Warehouse '{warehouse.name}' is inactive")
        if not warehouse.is_sales_point:
            raise BusinessRuleError(f"Sales are not allowed from '{warehouse.name}'")

        if data.customer_id is not None:
            customer = get_or_404(db, Customer, data.customer_id, "Customer")
            if not customer.is_active:
                raise BusinessRuleError(f"Customer '{customer.name}' is inactive")

        # Always handle products in the same order (lowest id first). Two sales happening at
        # once then lock stock rows in the same order and can never deadlock each other.
        lines = sorted(data.items, key=lambda line: line.product_id)

        products: dict[int, Product] = {}
        for line in lines:
            product = get_or_404(db, Product, line.product_id, "Product")
            if not product.is_active:
                raise BusinessRuleError(f"Product '{product.sku}' is inactive")
            products[line.product_id] = product

        subtotal = sum(
            (products[line.product_id].selling_price * line.quantity for line in lines), ZERO
        )
        if data.discount > subtotal:
            raise BusinessRuleError("Discount cannot be more than the sale subtotal")

        sale = Sale(
            # A temporary unique value. The real number needs the id, which we only get on flush.
            receipt_number=f"PENDING-{uuid.uuid4().hex}",
            payment_method=data.payment_method,
            subtotal=subtotal,
            discount=data.discount,
            total=subtotal - data.discount,
            note=data.note,
            customer_id=data.customer_id,
            warehouse_id=data.warehouse_id,
            sold_by_id=user.id,
        )
        for line in lines:
            product = products[line.product_id]
            sale.items.append(
                SaleItem(
                    product_id=product.id,
                    quantity=line.quantity,
                    unit_price=product.selling_price,  # copied now, so it can't change later
                    unit_cost=product.cost_price,
                    line_total=product.selling_price * line.quantity,
                )
            )
        db.add(sale)
        db.flush()
        sale_id = sale.id
        sale.receipt_number = f"S-{sale_id:06d}"

        # Take the stock out. If any product runs short, everything above is rolled back too.
        for line in lines:
            try:
                stock_service.record_movement(
                    db,
                    user,
                    line.product_id,
                    data.warehouse_id,
                    MovementType.SALE,
                    -line.quantity,
                    sale.receipt_number,
                    None,
                )
            except InsufficientStockError as exc:
                name = products[line.product_id].name
                raise InsufficientStockError(f"{name}: {exc.message}") from exc

    return get_sale(db, sale_id)

def void_sale(db: Session, user: User, sale_id: int, data: SaleVoid) -> Sale:
    with stock_service.unit_of_work(db):
        # Lock the sale first. Without this, two managers voiding at the same moment
        # could both put the stock back.
        locked = (
            select(Sale)
            .where(Sale.id == sale_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        sale = db.scalars(locked).first()
        if sale is None:
            from app.core.exceptions import NotFoundError

            raise NotFoundError(f"Sale with id {sale_id} not found")
        if sale.status == SaleStatus.VOIDED:
            raise BusinessRuleError("This sale has already been voided")

        for item in sorted(sale.items, key=lambda item: item.product_id):
            stock_service.record_movement(
                db,
                user,
                item.product_id,
                sale.warehouse_id,
                MovementType.SALE_RETURN,
                item.quantity,
                sale.receipt_number,
                f"Void: {data.reason}"[:255],
            )

        sale.status = SaleStatus.VOIDED
        sale.voided_at = datetime.now(timezone.utc).replace(tzinfo=None)  # UTC, like the database
        sale.voided_by_id = user.id
        sale.void_reason = data.reason

    return get_sale(db, sale_id)