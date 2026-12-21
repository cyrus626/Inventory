import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import SessionLocal
from app.models import Product, UserRole, Warehouse
from app.schemas.category import CategoryCreate
from app.schemas.product import ProductCreate
from app.schemas.stock import StockReceive
from app.schemas.supplier import SupplierCreate
from app.schemas.user import UserCreate
from app.schemas.warehouse import WarehouseCreate
from app.services import (
    category_service,
    product_service,
    stock_service,
    supplier_service,
    user_service,
    warehouse_service,
)

# sku, name, category, cost price, selling price, reorder level, starting quantity
DEMO_PRODUCTS = [
    ("PEN-001", "Blue Pen", "Stationery", "80.00", "150.00", 20, 100),
    ("NTB-001", "A4 Notebook", "Stationery", "300.00", "500.00", 15, 8),
    ("USB-016", "16GB Flash Drive", "Electronics", "2500.00", "4000.00", 5, 25),
    ("MSE-001", "Wireless Mouse", "Electronics", "3500.00", "5500.00", 5, 3),
    ("RIC-005", "Rice 5kg", "Groceries", "6000.00", "7500.00", 10, 40),
    ("OIL-001", "Vegetable Oil 1L", "Groceries", "1800.00", "2400.00", 10, 60),
]


def seed_essentials(db: Session) -> None:
    if not settings.first_admin_email or not settings.first_admin_password:
        sys.exit("Set FIRST_ADMIN_EMAIL and FIRST_ADMIN_PASSWORD in .env first")

    if user_service.get_by_email(db, settings.first_admin_email) is None:
        user_service.create_user(
            db,
            UserCreate(
                full_name=settings.first_admin_name,
                email=settings.first_admin_email,
                password=settings.first_admin_password,
                role=UserRole.ADMIN,
            ),
        )
        print("Created admin user")
    else:
        print("Admin user already exists")

    if db.scalars(select(Warehouse.id)).first() is None:
        warehouse_service.create_warehouse(db, WarehouseCreate(name="Main Warehouse"))
        print("Created Main Warehouse")


def seed_demo(db: Session) -> None:
    if db.scalars(select(Product.id)).first() is not None:
        print("Products already exist, skipping demo data")
        return

    admin = user_service.get_by_email(db, settings.first_admin_email)
    warehouse = db.scalars(select(Warehouse)).first()

    category_ids = {
        name: category_service.create_category(db, CategoryCreate(name=name)).id
        for name in ("Stationery", "Electronics", "Groceries")
    }
    supplier = supplier_service.create_supplier(db, SupplierCreate(name="Demo Supplies Ltd"))

    for sku, name, category, cost, price, reorder, quantity in DEMO_PRODUCTS:
        product = product_service.create_product(
            db,
            ProductCreate(
                sku=sku,
                name=name,
                category_id=category_ids[category],
                supplier_id=supplier.id,
                cost_price=cost,
                selling_price=price,
                reorder_level=reorder,
            ),
        )
        stock_service.receive_stock(
            db,
            admin,
            StockReceive(
                product_id=product.id,
                warehouse_id=warehouse.id,
                quantity=quantity,
                reference="DEMO-SEED",
            ),
        )
    print(f"Created {len(DEMO_PRODUCTS)} demo products with starting stock")


if __name__ == "__main__":
    session = SessionLocal()
    try:
        seed_essentials(session)
        if "--demo" in sys.argv:
            seed_demo(session)
    finally:
        session.close()