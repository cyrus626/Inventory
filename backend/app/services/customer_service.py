from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Customer, Sale, SaleStatus
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.services.base import apply_update, commit, get_or_404

NULLABLE = frozenset({"phone", "email", "address", "notes"})

def get_customer(db: Session, customer_id: int) -> Customer:
    return get_or_404(db, Customer, customer_id, "Customer")

def list_customers(
    db: Session,
    *,
    search: str | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[Customer], int]:
    stmt = select(Customer)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Customer.name.ilike(pattern),
                Customer.phone.ilike(pattern),
                Customer.email.ilike(pattern),
            )
        )
    if is_active is not None:
        stmt = stmt.where(Customer.is_active.is_(is_active))

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    page = stmt.order_by(Customer.name).offset(skip).limit(limit)
    return list(db.scalars(page)), total

def create_customer(db: Session, data: CustomerCreate) -> Customer:
    customer = Customer(**data.model_dump())
    db.add(customer)
    commit(db, "Could not create customer")
    db.refresh(customer)
    return customer

def update_customer(db: Session, customer_id: int, data: CustomerUpdate) -> Customer:
    customer = get_customer(db, customer_id)
    apply_update(customer, data, nullable=NULLABLE)
    commit(db, "Could not update customer")
    db.refresh(customer)
    return customer

def customer_stats(db: Session, customer_id: int) -> tuple[int, Decimal, datetime | None]:
    """(number of sales, total spent, date of last purchase). Voided sales don't count."""
    count, spent, last = db.execute(
        select(
            func.count(Sale.id),
            func.coalesce(func.sum(Sale.total), 0),
            func.max(Sale.created_at),
        ).where(Sale.customer_id == customer_id, Sale.status == SaleStatus.COMPLETED)
    ).one()
    return int(count), Decimal(str(spent)).quantize(Decimal("0.01")), last