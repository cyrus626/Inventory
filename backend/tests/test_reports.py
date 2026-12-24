from datetime import datetime, timezone
from decimal import Decimal

from tests.helpers import make_sale, prepare

def receive(client, data, headers, quantity):
    response = client.post(
        "/stock/receive",
        json={
            "product_id": data["product"]["id"],
            "warehouse_id": data["w1"]["id"],
            "quantity": quantity,
        },
        headers=headers,
    )
    assert response.status_code == 201, response.text


def test_summary_requires_login(client):
    assert client.get("/reports/summary").status_code == 401


def test_summary_counts_and_valuation(client, admin_headers, data):
    receive(client, data, admin_headers, 8)

    body = client.get("/reports/summary", headers=admin_headers).json()
    assert body["total_products"] == 1
    assert body["total_units"] == 8
    assert body["low_stock_count"] == 1  # 8 is at or below the reorder level of 10
    assert body["out_of_stock_count"] == 0
    assert Decimal(body["stock_value_retail"]) == Decimal("1200.00")  # 8 x 150.00
    assert Decimal(body["stock_value_cost"]) == Decimal("0.00")  # the test product has no cost

    assert len(body["activity"]) == 14
    today = body["activity"][-1]
    assert today["date"] == datetime.now(timezone.utc).date().isoformat()
    assert today["received"] == 8
    assert today["issued"] == 0


def test_product_without_stock_counts_as_out_of_stock(client, admin_headers, data):
    body = client.get("/reports/summary", headers=admin_headers).json()
    assert body["out_of_stock_count"] == 1
    assert body["total_units"] == 0


def test_money_is_hidden_from_non_managers(
    client, manager_headers, staff_headers, viewer_headers, data
):
    receive(client, data, manager_headers, 3)

    manager = client.get("/reports/summary", headers=manager_headers).json()
    assert Decimal(manager["potential_margin"]) == Decimal("450.00")

    for headers in (staff_headers, viewer_headers):
        body = client.get("/reports/summary", headers=headers).json()
        assert body["stock_value_cost"] is None
        assert body["stock_value_retail"] is None
        assert body["potential_margin"] is None
        assert body["total_units"] == 3  # the counts are still visible

def test_summary_includes_sales(client, admin_headers, staff_headers, data):
    prepare(client, data, admin_headers)  # cost 100.00, price 150.00, 50 in stock
    make_sale(client, data, admin_headers, quantity=3)

    body = client.get("/reports/summary", headers=admin_headers).json()
    assert body["sales_today_count"] == 1
    assert Decimal(body["revenue_today"]) == Decimal("450.00")
    assert Decimal(body["profit_today"]) == Decimal("150.00")
    assert Decimal(body["revenue_month"]) == Decimal("450.00")

    staff = client.get("/reports/summary", headers=staff_headers).json()
    assert staff["sales_today_count"] == 1  # counts are visible to everyone
    assert staff["revenue_today"] is None
    assert staff["profit_today"] is None