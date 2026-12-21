from fastapi import APIRouter, Depends, Query, status

from app.dependencies import DbSession, require_roles
from app.schemas.user import UserCreate, UserRead, UserUpdate
from app.services import user_service

# Every route in this file is Admin-only.
router = APIRouter(
    prefix="/users", tags=["users"], dependencies=[Depends(require_roles())]
)


@router.get("", response_model=list[UserRead])
def list_users(
    db: DbSession,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    return user_service.list_users(db, skip, limit)


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(data: UserCreate, db: DbSession):
    return user_service.create_user(db, data)


@router.get("/{user_id}", response_model=UserRead)
def get_user(user_id: int, db: DbSession):
    return user_service.get_user(db, user_id)


@router.patch("/{user_id}", response_model=UserRead)
def update_user(user_id: int, data: UserUpdate, db: DbSession):
    return user_service.update_user(db, user_id, data)