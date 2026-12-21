from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Category
from app.schemas.category import CategoryCreate, CategoryUpdate
from app.services.base import apply_update, commit, get_or_404

NAME_TAKEN = "A category with this name already exists"


def list_categories(db: Session) -> list[Category]:
    return list(db.scalars(select(Category).order_by(Category.name)))


def get_category(db: Session, category_id: int) -> Category:
    return get_or_404(db, Category, category_id, "Category")


def create_category(db: Session, data: CategoryCreate) -> Category:
    category = Category(**data.model_dump())
    db.add(category)
    commit(db, NAME_TAKEN)
    db.refresh(category)
    return category


def update_category(db: Session, category_id: int, data: CategoryUpdate) -> Category:
    category = get_category(db, category_id)
    apply_update(category, data, nullable=frozenset({"description"}))
    commit(db, NAME_TAKEN)
    db.refresh(category)
    return category


def delete_category(db: Session, category_id: int) -> None:
    category = get_category(db, category_id)
    db.delete(category)
    commit(db, "This category still has products and cannot be deleted")