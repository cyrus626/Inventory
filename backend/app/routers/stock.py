from datetime import datetime

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import DbSession, ManagerUser, StaffUser, get_current_user
from app.models import MovementType
from app.schemas.common import Page
from app.schemas.stock import (
    LowStockRead,
    StockAdjust,
    StockIssue,
    StockLevelRead,
    StockMovementRead,
    StockReceive,
    StockTransfer,
)
from app.services import stock_service

router = APIRouter(
    prefix="/stock", tags=["stock"], dependencies=[Depends(get_current_user)]
)


# ----- reading (any logged-in user, including Viewer) -----

@router.get("/levels", response_model=Page[StockLevelRead])
def stock_levels(
    db: DbSession,
    product_id: int | None = None,
    warehouse_id: int | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    items, total = stock_service.list_stock_levels(
        db, product_id=product_id, warehouse_id=warehouse_id, skip=skip, limit=limit
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/movements", response_model=Page[StockMovementRead])
def stock_movements(
    db: DbSession,
    product_id: int | None = None,
    warehouse_id: int | None = None,
    movement_type: MovementType | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    items, total = stock_service.list_movements(
        db,
        product_id=product_id,
        warehouse_id=warehouse_id,
        movement_type=movement_type,
        date_from=date_from,
        date_to=date_to,
        skip=skip,
        limit=limit,
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/low", response_model=list[LowStockRead])
def low_stock(db: DbSession):
    return [
        {"product": product, "total_quantity": qty, "reorder_level": product.reorder_level}
        for product, qty in stock_service.low_stock(db)
    ]


# ----- changing stock -----

@router.post("/receive", response_model=StockMovementRead, status_code=status.HTTP_201_CREATED)
def receive(data: StockReceive, db: DbSession, user: StaffUser):
    return stock_service.receive_stock(db, user, data)


@router.post("/issue", response_model=StockMovementRead, status_code=status.HTTP_201_CREATED)
def issue(data: StockIssue, db: DbSession, user: StaffUser):
    return stock_service.issue_stock(db, user, data)


@router.post("/transfer", response_model=list[StockMovementRead], status_code=status.HTTP_201_CREATED)
def transfer(data: StockTransfer, db: DbSession, user: StaffUser):
    out_movement, in_movement = stock_service.transfer_stock(db, user, data)
    return [out_movement, in_movement]


@router.post("/adjust", response_model=StockMovementRead, status_code=status.HTTP_201_CREATED)
def adjust(data: StockAdjust, db: DbSession, user: ManagerUser):
    return stock_service.adjust_stock(db, user, data)