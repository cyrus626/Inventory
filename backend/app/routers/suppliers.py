from fastapi import APIRouter, Depends, status

from app.dependencies import DbSession, ManagerUser, get_current_user
from app.schemas.supplier import SupplierCreate, SupplierRead, SupplierUpdate
from app.services import supplier_service

router = APIRouter(
    prefix="/suppliers", tags=["suppliers"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=list[SupplierRead])
def list_suppliers(db: DbSession, only_active: bool = False):
    return supplier_service.list_suppliers(db, only_active)


@router.get("/{supplier_id}", response_model=SupplierRead)
def get_supplier(supplier_id: int, db: DbSession):
    return supplier_service.get_supplier(db, supplier_id)


@router.post("", response_model=SupplierRead, status_code=status.HTTP_201_CREATED)
def create_supplier(data: SupplierCreate, db: DbSession, _: ManagerUser):
    return supplier_service.create_supplier(db, data)


@router.patch("/{supplier_id}", response_model=SupplierRead)
def update_supplier(supplier_id: int, data: SupplierUpdate, db: DbSession, _: ManagerUser):
    return supplier_service.update_supplier(db, supplier_id, data)


@router.delete("/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supplier(supplier_id: int, db: DbSession, _: ManagerUser):
    supplier_service.delete_supplier(db, supplier_id)