from fastapi import APIRouter, Depends, status

from app.dependencies import DbSession, ManagerUser, get_current_user
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate
from app.services import category_service

# Everyone logged in can read. Write routes add a role check on top.
router = APIRouter(
    prefix="/categories", tags=["categories"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=list[CategoryRead])
def list_categories(db: DbSession):
    return category_service.list_categories(db)


@router.get("/{category_id}", response_model=CategoryRead)
def get_category(category_id: int, db: DbSession):
    return category_service.get_category(db, category_id)


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, db: DbSession, _: ManagerUser):
    return category_service.create_category(db, data)


@router.patch("/{category_id}", response_model=CategoryRead)
def update_category(category_id: int, data: CategoryUpdate, db: DbSession, _: ManagerUser):
    return category_service.update_category(db, category_id, data)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: DbSession, _: ManagerUser):
    category_service.delete_category(db, category_id)