from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, ConflictError
from app.core.security import hash_password, verify_password
from app.models import User, UserRole
from app.schemas.user import PasswordChange, ProfileUpdate, UserCreate, UserUpdate
from app.services.base import apply_update, commit, get_or_404

EMAIL_TAKEN = "A user with this email already exists"


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalars(select(User).where(User.email == email.lower())).first()


def get_user(db: Session, user_id: int) -> User:
    return get_or_404(db, User, user_id, "User")


def list_users(db: Session, skip: int = 0, limit: int = 50) -> list[User]:
    stmt = select(User).order_by(User.id).offset(skip).limit(limit)
    return list(db.scalars(stmt))


def create_user(db: Session, data: UserCreate) -> User:
    email = data.email.lower()
    if get_by_email(db, email):
        raise ConflictError(EMAIL_TAKEN)

    user = User(
        full_name=data.full_name,
        email=email,
        hashed_password=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    commit(db, EMAIL_TAKEN)
    db.refresh(user)
    return user


def authenticate(db: Session, email: str, password: str) -> User | None:
    """Returns the user if the credentials are valid, otherwise None."""
    user = get_by_email(db, email)
    if user is None or not user.is_active:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def _active_admin_count(db: Session) -> int:
    stmt = select(func.count()).select_from(User).where(
        User.role == UserRole.ADMIN, User.is_active.is_(True)
    )
    return db.scalar(stmt)


def update_user(db: Session, user_id: int, data: UserUpdate) -> User:
    user = get_user(db, user_id)

    new_role = data.role or user.role
    new_active = user.is_active if data.is_active is None else data.is_active
    removing_admin = (
        user.role == UserRole.ADMIN
        and user.is_active
        and (new_role != UserRole.ADMIN or not new_active)
    )
    if removing_admin and _active_admin_count(db) <= 1:
        raise BusinessRuleError("Cannot demote or deactivate the last active admin")

    apply_update(user, data)
    if data.email:
        user.email = data.email.lower()
    commit(db, EMAIL_TAKEN)
    db.refresh(user)
    return user


def change_password(db: Session, user: User, data: PasswordChange) -> None:
    if not verify_password(data.current_password, user.hashed_password):
        raise BusinessRuleError("Current password is incorrect")
    user.hashed_password = hash_password(data.new_password)
    db.commit()

def reset_password(db: Session, user_id: int, new_password: str) -> None:
    """Admin sets a new password for someone who forgot theirs."""
    user = get_user(db, user_id)
    user.hashed_password = hash_password(new_password)
    db.commit()

def update_profile(db: Session, user: User, data: ProfileUpdate) -> User:
    user.full_name = data.full_name
    db.commit()
    db.refresh(user)
    return user