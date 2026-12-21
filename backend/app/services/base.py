from typing import TypeVar

from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError

T = TypeVar("T")


def get_or_404(db: Session, model: type[T], obj_id: int, label: str) -> T:
    obj = db.get(model, obj_id)
    if obj is None:
        raise NotFoundError(f"{label} with id {obj_id} not found")
    return obj


def apply_update(obj, data: BaseModel, nullable: frozenset[str] = frozenset()) -> None:
    """Copy only the fields the client actually sent onto the model.

    A null is ignored unless the field is listed in `nullable`, so a client
    can't wipe a required column by sending {"name": null}.
    """
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is None and field not in nullable:
            continue
        setattr(obj, field, value)


def commit(db: Session, conflict_message: str) -> None:
    """Commit, turning a database integrity error into a friendly ConflictError."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(conflict_message) from exc