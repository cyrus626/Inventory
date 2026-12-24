from datetime import datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    MovementType,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
    StockLevel,
    StockMovement,
)
from app.services import stock_service

# For the activity chart: sold stock counts as "issued", and a voided sale coming back
# counts as "received", so a voided sale cancels itself out.
_RECEIVED = (MovementType.IN, MovementType.SALE_RETURN)
_ISSUED = (MovementType.OUT, MovementType.SALE)

def _money(value) -> Decimal:
    # str() first: SQLite may hand back a float, and Decimal(float) keeps the float's noise.
    return Decimal(str(value)).quantize(Decimal("0.01"))

def _out_of_stock_count(db: Session) -> int:
    """Active products whose total stock, across all warehouses, is zero."""
    total = func.coalesce(func.sum(StockLevel.quantity), 0)
    per_product = (
        select(Product.id)
        .outerjoin(StockLevel, StockLevel.product_id == Product.id)
        .where(Product.is_active.is_(True))
        .group_by(Product.id)
        .having(total == 0)
        .subquery()
    )
    return db.scalar(select(func.count()).select_from(per_product))

def _daily_activity(db: Session, days: int) -> list[dict]:
    """Units received and issued per day (UTC) for the last `days` days, with empty days as zeros."""
    today = datetime.now(timezone.utc).date()
    first = today - timedelta(days=days - 1)
    since = datetime.combine(first, time.min)

    day = func.date(StockMovement.created_at)
    rows = db.execute(
        select(day, StockMovement.movement_type, func.sum(func.abs(StockMovement.quantity_change)))
        .where(
            StockMovement.created_at >= since,
            # Transfers and adjustments are left out of this chart.
            StockMovement.movement_type.in_([*_RECEIVED, *_ISSUED]),
        )
        .group_by(day, StockMovement.movement_type)
    )

    buckets = {}
    for offset in range(days):
        label = (first + timedelta(days=offset)).isoformat()
        buckets[label] = {"date": label, "received": 0, "issued": 0}

    for movement_day, movement_type, total in rows:
        bucket = buckets.get(str(movement_day))
        if bucket is None:
            continue
        key = "received" if movement_type in _RECEIVED else "issued"
        bucket[key] += int(total)

    return list(buckets.values())

def _sales_totals(db: Session, since: datetime) -> tuple[int, Decimal, Decimal]:
    """(number of sales, revenue, profit) for completed sales since `since` (UTC)."""
    count, revenue = db.execute(
        select(func.count(Sale.id), func.coalesce(func.sum(Sale.total), 0)).where(
            Sale.status == SaleStatus.COMPLETED, Sale.created_at >= since
        )
    ).one()
    cost = db.scalar(
        select(func.coalesce(func.sum(SaleItem.quantity * SaleItem.unit_cost), 0))
        .select_from(SaleItem)
        .join(Sale, Sale.id == SaleItem.sale_id)
        .where(Sale.status == SaleStatus.COMPLETED, Sale.created_at >= since)
    )
    revenue = _money(revenue)
    return int(count), revenue, revenue - _money(cost)

def dashboard_summary(db: Session, days: int = 14) -> dict:
    total_products = db.scalar(
        select(func.count()).select_from(Product).where(Product.is_active.is_(True))
    )

    units, cost_value, retail_value = db.execute(
        select(
            func.coalesce(func.sum(StockLevel.quantity), 0),
            func.coalesce(func.sum(StockLevel.quantity * Product.cost_price), 0),
            func.coalesce(func.sum(StockLevel.quantity * Product.selling_price), 0),
        )
        .select_from(StockLevel)
        .join(Product, Product.id == StockLevel.product_id)
        .where(Product.is_active.is_(True))
    ).one()

    today_start = datetime.combine(datetime.now(timezone.utc).date(), time.min)
    month_start = today_start.replace(day=1)
    sales_today, revenue_today, profit_today = _sales_totals(db, today_start)
    sales_month, revenue_month, profit_month = _sales_totals(db, month_start)

    return {
        "total_products": total_products,
        "total_units": int(units),
        "low_stock_count": len(stock_service.low_stock(db)),
        "out_of_stock_count": _out_of_stock_count(db),
        "sales_today_count": sales_today,
        "sales_month_count": sales_month,
        "stock_value_cost": _money(cost_value),
        "stock_value_retail": _money(retail_value),
        "revenue_today": revenue_today,
        "revenue_month": revenue_month,
        "profit_today": profit_today,
        "profit_month": profit_month,
        "activity": _daily_activity(db, days),
    }