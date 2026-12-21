from fastapi import APIRouter, Depends, status

from app.dependencies import DbSession, ManagerUser, get_current_user
from app.schemas.warehouse import WarehouseCreate, WarehouseRead, WarehouseUpdate
from app.services import warehouse_service

router = APIRouter(
    prefix="/warehouses", tags=["warehouses"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=list[WarehouseRead])
def list_warehouses(db: DbSession, only_active: bool = False):
    return warehouse_service.list_warehouses(db, only_active)


@router.get("/{warehouse_id}", response_model=WarehouseRead)
def get_warehouse(warehouse_id: int, db: DbSession):
    return warehouse_service.get_warehouse(db, warehouse_id)


@router.post("", response_model=WarehouseRead, status_code=status.HTTP_201_CREATED)
def create_warehouse(data: WarehouseCreate, db: DbSession, _: ManagerUser):
    return warehouse_service.create_warehouse(db, data)


@router.patch("/{warehouse_id}", response_model=WarehouseRead)
def update_warehouse(warehouse_id: int, data: WarehouseUpdate, db: DbSession, _: ManagerUser):
    return warehouse_service.update_warehouse(db, warehouse_id, data)