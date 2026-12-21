from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Category, Product, Supplier
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.base import apply_update, commit, get_or_404

DUPLICATE = "A product with this SKU or barcode already exists"


def _load_options():
    # Fetch category and supplier in the same query (avoids one extra query per product).
    return (joinedload(Product.category), joinedload(Product.supplier))


def get_product(db: Session, product_id: int) -> Product:
    stmt = select(Product).options(*_load_options()).where(Product.id == product_id)
    product = db.scalars(stmt).first()
    if product is None:
        raise NotFoundError(f"Product with id {product_id} not found")
    return product


def list_products(
    db: Session,
    *,
    search: str | None = None,
    category_id: int | None = None,
    supplier_id: int | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[Product], int]:
    """Returns (items for this page, total number of matches)."""
    stmt = select(Product)

    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(pattern),
                Product.sku.ilike(pattern),
                Product.barcode.ilike(pattern),
            )
        )
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if supplier_id is not None:
        stmt = stmt.where(Product.supplier_id == supplier_id)
    if is_active is not None:
        stmt = stmt.where(Product.is_active.is_(is_active))

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    page = stmt.options(*_load_options()).order_by(Product.name).offset(skip).limit(limit)
    return list(db.scalars(page)), total


def create_product(db: Session, data: ProductCreate) -> Product:
    if db.scalars(select(Product.id).where(Product.sku == data.sku)).first():
        raise ConflictError("A product with this SKU already exists")

    get_or_404(db, Category, data.category_id, "Category")
    if data.supplier_id is not None:
        get_or_404(db, Supplier, data.supplier_id, "Supplier")

    product = Product(**data.model_dump())
    db.add(product)
    commit(db, DUPLICATE)
    return get_product(db, product.id)


def update_product(db: Session, product_id: int, data: ProductUpdate) -> Product:
    product = get_product(db, product_id)

    if data.category_id is not None:
        get_or_404(db, Category, data.category_id, "Category")
    if data.supplier_id is not None:
        get_or_404(db, Supplier, data.supplier_id, "Supplier")

    apply_update(
        product, data, nullable=frozenset({"barcode", "description", "supplier_id"})
    )
    commit(db, DUPLICATE)
    return get_product(db, product_id)