def post_ok(client, url, payload, headers):
    """POST that must succeed. Used for setup steps inside a test."""
    response = client.post(url, json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def stock_payload(data, quantity, warehouse="w1"):
    return {
        "product_id": data["product"]["id"],
        "warehouse_id": data[warehouse]["id"],
        "quantity": quantity,
    }


def transfer_payload(data, quantity, from_wh="w1", to_wh="w2"):
    return {
        "product_id": data["product"]["id"],
        "from_warehouse_id": data[from_wh]["id"],
        "to_warehouse_id": data[to_wh]["id"],
        "quantity": quantity,
    }


def level(client, headers, data, warehouse="w1"):
    response = client.get(
        "/stock/levels",
        params={
            "product_id": data["product"]["id"],
            "warehouse_id": data[warehouse]["id"],
        },
        headers=headers,
    )
    items = response.json()["items"]
    return items[0]["quantity"] if items else 0


def test_receive_increases_stock(client, admin_headers, data):
    movement = post_ok(client, "/stock/receive", stock_payload(data, 20), admin_headers)
    assert movement["quantity_change"] == 20
    assert movement["movement_type"] == "in"
    assert level(client, admin_headers, data) == 20


def test_cannot_issue_more_than_available(client, admin_headers, data):
    post_ok(client, "/stock/receive", stock_payload(data, 30), admin_headers)

    response = client.post("/stock/issue", json=stock_payload(data, 100), headers=admin_headers)
    assert response.status_code == 400
    assert "Only 30 in stock" in response.json()["detail"]
    assert level(client, admin_headers, data) == 30  # the failed request changed nothing


def test_transfer_moves_stock(client, admin_headers, data):
    post_ok(client, "/stock/receive", stock_payload(data, 30), admin_headers)

    movements = post_ok(client, "/stock/transfer", transfer_payload(data, 10), admin_headers)
    assert len(movements) == 2
    assert {m["movement_type"] for m in movements} == {"transfer_out", "transfer_in"}
    assert movements[0]["reference"] == movements[1]["reference"]

    assert level(client, admin_headers, data, "w1") == 20
    assert level(client, admin_headers, data, "w2") == 10


def test_transfer_to_same_warehouse_is_rejected(client, admin_headers, data):
    payload = transfer_payload(data, 5, from_wh="w1", to_wh="w1")
    response = client.post("/stock/transfer", json=payload, headers=admin_headers)
    assert response.status_code == 422


def test_adjust_sets_counted_quantity(client, admin_headers, data):
    post_ok(client, "/stock/receive", stock_payload(data, 30), admin_headers)

    payload = {
        "product_id": data["product"]["id"],
        "warehouse_id": data["w1"]["id"],
        "counted_quantity": 25,
        "note": "Stock take",
    }
    movement = post_ok(client, "/stock/adjust", payload, admin_headers)
    assert movement["quantity_change"] == -5
    assert level(client, admin_headers, data) == 25


def test_inactive_product_cannot_move_stock(client, admin_headers, data):
    product_id = data["product"]["id"]
    client.patch(f"/products/{product_id}", json={"is_active": False}, headers=admin_headers)

    response = client.post("/stock/receive", json=stock_payload(data, 10), headers=admin_headers)
    assert response.status_code == 400
    assert "inactive" in response.json()["detail"]


def test_history_adds_up_to_level(client, admin_headers, data):
    """The rule that makes the whole design trustworthy."""
    post_ok(client, "/stock/receive", stock_payload(data, 50), admin_headers)
    post_ok(client, "/stock/issue", stock_payload(data, 20), admin_headers)
    post_ok(client, "/stock/transfer", transfer_payload(data, 10), admin_headers)
    post_ok(
        client,
        "/stock/adjust",
        {
            "product_id": data["product"]["id"],
            "warehouse_id": data["w1"]["id"],
            "counted_quantity": 18,
            "note": "Stock take",
        },
        admin_headers,
    )

    response = client.get(
        "/stock/movements",
        params={"product_id": data["product"]["id"], "limit": 200},
        headers=admin_headers,
    )
    movements = response.json()["items"]
    assert len(movements) == 5

    for warehouse in ("w1", "w2"):
        warehouse_id = data[warehouse]["id"]
        total = sum(m["quantity_change"] for m in movements if m["warehouse_id"] == warehouse_id)
        assert total == level(client, admin_headers, data, warehouse)


def test_low_stock_report(client, admin_headers, data):
    post_ok(client, "/stock/receive", stock_payload(data, 50), admin_headers)
    assert client.get("/stock/low", headers=admin_headers).json() == []

    post_ok(client, "/stock/issue", stock_payload(data, 45), admin_headers)
    low = client.get("/stock/low", headers=admin_headers).json()
    assert len(low) == 1
    assert low[0]["product"]["sku"] == "PEN-001"
    assert low[0]["total_quantity"] == 5

def test_movements_include_names(client, admin_headers, data):
    post_ok(client, "/stock/receive", stock_payload(data, 5), admin_headers)

    movement = client.get("/stock/movements", headers=admin_headers).json()["items"][0]
    assert movement["product"]["sku"] == "PEN-001"
    assert movement["warehouse"]["name"] == "Main"
    assert movement["performed_by"]["full_name"] == "admin user"