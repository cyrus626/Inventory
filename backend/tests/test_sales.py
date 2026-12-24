from decimal import Decimal

from tests.helpers import make_sale, prepare, sale_payload, stock_level


def test_sale_reduces_stock_and_records_movement(client, admin_headers, data):
    prepare(client, data, admin_headers)
    sale = make_sale(client, data, admin_headers, quantity=3)

    assert sale["receipt_number"] == "S-000001"
    assert sale["status"] == "completed"
    assert Decimal(sale["subtotal"]) == Decimal("450.00")
    assert Decimal(sale["total"]) == Decimal("450.00")
    assert sale["items"][0]["quantity"] == 3
    assert Decimal(sale["items"][0]["unit_price"]) == Decimal("150.00")
    assert stock_level(client, admin_headers, data) == 47

    response = client.get(
        "/stock/movements", params={"movement_type": "sale"}, headers=admin_headers
    )
    movements = response.json()["items"]
    assert len(movements) == 1
    assert movements[0]["quantity_change"] == -3
    assert movements[0]["reference"] == "S-000001"


def test_discount_rules(client, admin_headers, data):
    prepare(client, data, admin_headers)

    sale = make_sale(client, data, admin_headers, quantity=3, discount="50.00")
    assert Decimal(sale["discount"]) == Decimal("50.00")
    assert Decimal(sale["total"]) == Decimal("400.00")

    too_much = client.post("/sales", json=sale_payload(data, 1, discount="999.00"), headers=admin_headers)
    assert too_much.status_code == 400


def test_insufficient_stock_rolls_back_everything(client, admin_headers, data):
    prepare(client, data, admin_headers, quantity=5)

    response = client.post("/sales", json=sale_payload(data, 10), headers=admin_headers)
    assert response.status_code == 400
    assert "Blue Pen" in response.json()["detail"]

    assert stock_level(client, admin_headers, data) == 5
    assert client.get("/sales", headers=admin_headers).json()["total"] == 0


def test_sale_keeps_prices_from_the_time_of_sale(client, admin_headers, data):
    prepare(client, data, admin_headers)
    sale = make_sale(client, data, admin_headers, quantity=2)

    product_id = data["product"]["id"]
    client.patch(
        f"/products/{product_id}",
        json={"selling_price": "200.00", "cost_price": "120.00"},
        headers=admin_headers,
    )

    detail = client.get(f"/sales/{sale['id']}", headers=admin_headers).json()
    item = detail["items"][0]
    assert Decimal(item["unit_price"]) == Decimal("150.00")
    assert Decimal(item["unit_cost"]) == Decimal("100.00")
    assert Decimal(detail["profit"]) == Decimal("100.00")  # 300.00 revenue - 200.00 cost


def test_void_restores_stock(client, admin_headers, manager_headers, data):
    prepare(client, data, admin_headers)
    sale = make_sale(client, data, admin_headers, quantity=3)
    assert stock_level(client, admin_headers, data) == 47

    response = client.post(
        f"/sales/{sale['id']}/void",
        json={"reason": "Customer returned the items"},
        headers=manager_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "voided"
    assert body["void_reason"] == "Customer returned the items"
    assert body["voided_by"]["full_name"] == "manager user"
    assert stock_level(client, admin_headers, data) == 50

    returns = client.get(
        "/stock/movements", params={"movement_type": "sale_return"}, headers=admin_headers
    ).json()["items"]
    assert len(returns) == 1
    assert returns[0]["quantity_change"] == 3

    again = client.post(
        f"/sales/{sale['id']}/void", json={"reason": "Second try"}, headers=manager_headers
    )
    assert again.status_code == 400
    assert stock_level(client, admin_headers, data) == 50  # not restocked twice


def test_only_managers_can_void(client, admin_headers, staff_headers, data):
    prepare(client, data, admin_headers)
    sale = make_sale(client, data, staff_headers, quantity=1)  # staff may sell

    response = client.post(
        f"/sales/{sale['id']}/void", json={"reason": "A mistake"}, headers=staff_headers
    )
    assert response.status_code == 403


def test_cost_and_profit_hidden_from_staff(client, admin_headers, staff_headers, manager_headers, data):
    prepare(client, data, admin_headers)
    sale = make_sale(client, data, staff_headers, quantity=3)

    assert sale["total_cost"] is None
    assert sale["profit"] is None
    assert sale["items"][0]["unit_cost"] is None

    detail = client.get(f"/sales/{sale['id']}", headers=manager_headers).json()
    assert Decimal(detail["total_cost"]) == Decimal("300.00")
    assert Decimal(detail["profit"]) == Decimal("150.00")


def test_duplicate_product_lines_are_rejected(client, admin_headers, data):
    prepare(client, data, admin_headers)
    payload = sale_payload(data, 1)
    payload["items"].append({"product_id": data["product"]["id"], "quantity": 2})

    assert client.post("/sales", json=payload, headers=admin_headers).status_code == 422


def test_cannot_sell_from_a_location_that_is_not_a_sales_point(client, admin_headers, data):
    prepare(client, data, admin_headers)
    patch = client.patch(
        f"/warehouses/{data['w1']['id']}", json={"is_sales_point": False}, headers=admin_headers
    )
    assert patch.status_code == 200

    response = client.post("/sales", json=sale_payload(data, 1), headers=admin_headers)
    assert response.status_code == 400
    assert "not allowed" in response.json()["detail"]


def test_viewer_can_read_sales_but_not_make_them(client, admin_headers, viewer_headers, data):
    prepare(client, data, admin_headers)

    response = client.post("/sales", json=sale_payload(data, 1), headers=viewer_headers)
    assert response.status_code == 403
    assert client.get("/sales", headers=viewer_headers).status_code == 200


def test_sales_list_and_filters(client, admin_headers, manager_headers, data):
    prepare(client, data, admin_headers)
    first = make_sale(client, data, admin_headers, quantity=1)
    second = make_sale(client, data, admin_headers, quantity=2)
    client.post(
        f"/sales/{first['id']}/void", json={"reason": "Test void"}, headers=manager_headers
    )

    everything = client.get("/sales", headers=admin_headers).json()
    assert everything["total"] == 2
    assert everything["items"][0]["receipt_number"] == second["receipt_number"]  # newest first

    voided = client.get("/sales", params={"status": "voided"}, headers=admin_headers).json()
    assert voided["total"] == 1
    assert voided["items"][0]["id"] == first["id"]