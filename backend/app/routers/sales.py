from datetime import datetime

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import CurrentUser, DbSession, ManagerUser, StaffUser, get_current_user
from app.models import SaleStatus, UserRole
from app.schemas.common import Page
from app.schemas.sale import SaleCreate, SaleRead, SaleSummary, SaleVoid
from app.services import sale_service

router = APIRouter(prefix="/sales", tags=["sales"], dependencies=[Depends(get_current_user)])

def present(sale, user) -> SaleRead:
    """Build the response, leaving out cost and profit unless the caller is a manager."""
    read = SaleRead.model_validate(sale)
    if user.role not in (UserRole.ADMIN, UserRole.MANAGER):
        read.total_cost = None
        read.profit = None
        for item in read.items:
            item.unit_cost = None
    return read

@router.get("", response_model=Page[SaleSummary])
def list_sales(
    db: DbSession,
    warehouse_id: int | None = None,
    customer_id: int | None = None,
    sale_status: SaleStatus | None = Query(None, alias="status"),
    search: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    items, total = sale_service.list_sales(
        db,
        warehouse_id=warehouse_id,
        customer_id=customer_id,
        status=sale_status,
        search=search,
        date_from=date_from,
        date_to=date_to,
        skip=skip,
        limit=limit,
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}

@router.get("/{sale_id}", response_model=SaleRead)
def get_sale(sale_id: int, db: DbSession, user: CurrentUser):
    return present(sale_service.get_sale(db, sale_id), user)

@router.post("", response_model=SaleRead, status_code=status.HTTP_201_CREATED)
def create_sale(data: SaleCreate, db: DbSession, user: StaffUser):
    return present(sale_service.create_sale(db, user, data), user)

@router.post("/{sale_id}/void", response_model=SaleRead)
def void_sale(sale_id: int, data: SaleVoid, db: DbSession, user: ManagerUser):
    return present(sale_service.void_sale(db, user, sale_id, data), user)