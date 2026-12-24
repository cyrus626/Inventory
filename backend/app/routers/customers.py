from fastapi import APIRouter, Depends, Query, status

from app.dependencies import DbSession, ManagerUser, StaffUser, get_current_user
from app.schemas.common import Page
from app.schemas.customer import (
    CustomerCreate,
    CustomerDetail,
    CustomerRead,
    CustomerUpdate,
)
from app.services import customer_service

router = APIRouter(
    prefix="/customers", tags=["customers"], dependencies=[Depends(get_current_user)]
)

@router.get("", response_model=Page[CustomerRead])
def list_customers(
    db: DbSession,
    search: str | None = None,
    is_active: bool | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    items, total = customer_service.list_customers(
        db, search=search, is_active=is_active, skip=skip, limit=limit
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}

@router.get("/{customer_id}", response_model=CustomerDetail)
def get_customer(customer_id: int, db: DbSession):
    customer = customer_service.get_customer(db, customer_id)
    count, spent, last = customer_service.customer_stats(db, customer_id)
    return CustomerDetail(
        **CustomerRead.model_validate(customer).model_dump(),
        sales_count=count,
        total_spent=spent,
        last_purchase_at=last,
    )

@router.post("", response_model=CustomerRead, status_code=status.HTTP_201_CREATED)
def create_customer(data: CustomerCreate, db: DbSession, _: StaffUser):
    return customer_service.create_customer(db, data)

@router.patch("/{customer_id}", response_model=CustomerRead)
def update_customer(customer_id: int, data: CustomerUpdate, db: DbSession, _: ManagerUser):
    return customer_service.update_customer(db, customer_id, data)