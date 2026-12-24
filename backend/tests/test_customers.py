from decimal import Decimal

from tests.helpers import make_sale, prepare, sale_payload


def customer_payload(**extra):
    payload = {"name": "Ada Buyer", "phone": "0800000000"}
    payload.update(extra)
    return payload


def test_staff_can_create_but_not_edit_customers(client, staff_headers, manager_headers):
    created = client.post("/customers", json=customer_payload(), headers=staff_headers)
    assert created.status_code == 201
    customer_id = created.json()["id"]

    denied = client.patch(f"/customers/{customer_id}", json={"notes": "VIP"}, headers=staff_headers)
    assert denied.status_code == 403

    edited = client.patch(f"/customers/{customer_id}", json={"notes": "VIP"}, headers=manager_headers)
    assert edited.status_code == 200
    assert edited.json()["notes"] == "VIP"


def test_customer_search(client, admin_headers):
    client.post("/customers", json=customer_payload(), headers=admin_headers)
    client.post("/customers", json=customer_payload(name="Bola Shopper", phone="0811111111"), headers=admin_headers)

    found = client.get("/customers", params={"search": "ada"}, headers=admin_headers).json()
    assert found["total"] == 1
    assert found["items"][0]["name"] == "Ada Buyer"


def test_customer_detail_shows_purchase_totals(client, admin_headers, data):
    prepare(client, data, admin_headers)
    customer = client.post("/customers", json=customer_payload(), headers=admin_headers).json()
    make_sale(client, data, admin_headers, quantity=3, customer_id=customer["id"])

    detail = client.get(f"/customers/{customer['id']}", headers=admin_headers).json()
    assert detail["sales_count"] == 1
    assert Decimal(detail["total_spent"]) == Decimal("450.00")
    assert detail["last_purchase_at"] is not None


def test_voided_sales_do_not_count_towards_total_spent(client, admin_headers, manager_headers, data):
    prepare(client, data, admin_headers)
    customer = client.post("/customers", json=customer_payload(), headers=admin_headers).json()
    sale = make_sale(client, data, admin_headers, quantity=3, customer_id=customer["id"])
    client.post(f"/sales/{sale['id']}/void", json={"reason": "Changed mind"}, headers=manager_headers)

    detail = client.get(f"/customers/{customer['id']}", headers=admin_headers).json()
    assert detail["sales_count"] == 0
    assert Decimal(detail["total_spent"]) == Decimal("0.00")


def test_inactive_customer_cannot_buy(client, admin_headers, data):
    prepare(client, data, admin_headers)
    customer = client.post("/customers", json=customer_payload(), headers=admin_headers).json()
    client.patch(f"/customers/{customer['id']}", json={"is_active": False}, headers=admin_headers)

    response = client.post(
        "/sales", json=sale_payload(data, 1, customer_id=customer["id"]), headers=admin_headers
    )
    assert response.status_code == 400