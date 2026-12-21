from fastapi import APIRouter, Depends, Query, status

from app.dependencies import DbSession, ManagerUser, get_current_user
from app.schemas.common import Page
from app.schemas.product import ProductCreate, ProductRead, ProductUpdate
from app.services import product_service

router = APIRouter(
    prefix="/products", tags=["products"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=Page[ProductRead])
def list_products(
    db: DbSession,
    search: str | None = None,
    category_id: int | None = None,
    supplier_id: int | None = None,
    is_active: bool | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    items, total = product_service.list_products(
        db,
        search=search,
        category_id=category_id,
        supplier_id=supplier_id,
        is_active=is_active,
        skip=skip,
        limit=limit,
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/{product_id}", response_model=ProductRead)
def get_product(product_id: int, db: DbSession):
    return product_service.get_product(db, product_id)


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductCreate, db: DbSession, _: ManagerUser):
    return product_service.create_product(db, data)


@router.patch("/{product_id}", response_model=ProductRead)
def update_product(product_id: int, data: ProductUpdate, db: DbSession, _: ManagerUser):
    return product_service.update_product(db, product_id, data)