import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401  (registers every table)
from app.database import Base, get_db
from app.main import app
from app.models import UserRole
from app.schemas.user import UserCreate
from app.services import user_service

PASSWORD = "password123"


@pytest.fixture()
def engine():
    """A fresh, empty in-memory database for every single test."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # keeps one shared in-memory database alive
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture()
def client(engine):
    TestSession = sessionmaker(bind=engine, autoflush=False)

    def override_get_db():
        session = TestSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _headers_for(client, engine, role: UserRole) -> dict:
    """Create a user with this role, log in, and return the auth header."""
    email = f"{role.value}@test.com"
    with sessionmaker(bind=engine)() as session:
        user_service.create_user(
            session,
            UserCreate(full_name=f"{role.value} user", email=email, password=PASSWORD, role=role),
        )
    response = client.post("/auth/login", data={"username": email, "password": PASSWORD})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def admin_headers(client, engine):
    return _headers_for(client, engine, UserRole.ADMIN)


@pytest.fixture()
def manager_headers(client, engine):
    return _headers_for(client, engine, UserRole.MANAGER)


@pytest.fixture()
def staff_headers(client, engine):
    return _headers_for(client, engine, UserRole.STAFF)


@pytest.fixture()
def viewer_headers(client, engine):
    return _headers_for(client, engine, UserRole.VIEWER)


@pytest.fixture()
def data(client, admin_headers):
    """A category, two warehouses and one product (reorder level 10) to work with."""
    category = client.post("/categories", json={"name": "Stationery"}, headers=admin_headers).json()
    w1 = client.post("/warehouses", json={"name": "Main"}, headers=admin_headers).json()
    w2 = client.post("/warehouses", json={"name": "Shop"}, headers=admin_headers).json()
    product = client.post(
        "/products",
        json={
            "sku": "PEN-001",
            "name": "Blue Pen",
            "category_id": category["id"],
            "selling_price": "150.00",
            "reorder_level": 10,
        },
        headers=admin_headers,
    ).json()
    return {"category": category, "w1": w1, "w2": w2, "product": product}