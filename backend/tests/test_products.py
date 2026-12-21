from decimal import Decimal


def product_payload(category_id, **overrides):
    payload = {
        "sku": "NTB-001",
        "name": "Notebook",
        "category_id": category_id,
        "selling_price": "500.00",
    }
    payload.update(overrides)
    return payload


def test_create_product(client, admin_headers, data):
    response = client.post(
        "/products", json=product_payload(data["category"]["id"]), headers=admin_headers
    )
    assert response.status_code == 201
    body = response.json()
    assert body["category"]["name"] == "Stationery"
    assert body["supplier"] is None
    assert Decimal(body["selling_price"]) == Decimal("500.00")


def test_duplicate_sku_is_rejected(client, admin_headers, data):
    payload = product_payload(data["category"]["id"], sku="PEN-001")
    response = client.post("/products", json=payload, headers=admin_headers)
    assert response.status_code == 409
    assert "SKU" in response.json()["detail"]


def test_negative_price_is_rejected(client, admin_headers, data):
    payload = product_payload(data["category"]["id"], selling_price="-5")
    response = client.post("/products", json=payload, headers=admin_headers)
    assert response.status_code == 422


def test_search_and_total(client, admin_headers, data):
    client.post("/products", json=product_payload(data["category"]["id"]), headers=admin_headers)

    everything = client.get("/products", headers=admin_headers).json()
    assert everything["total"] == 2

    found = client.get("/products", params={"search": "pen"}, headers=admin_headers).json()
    assert found["total"] == 1
    assert found["items"][0]["sku"] == "PEN-001"


def test_partial_update_changes_only_sent_fields(client, admin_headers, data):
    product_id = data["product"]["id"]
    response = client.patch(
        f"/products/{product_id}", json={"reorder_level": 25}, headers=admin_headers
    )
    assert response.status_code == 200
    body = response.json()
    assert body["reorder_level"] == 25
    assert body["name"] == "Blue Pen"  # untouched


def test_cannot_delete_category_in_use(client, admin_headers, data):
    category_id = data["category"]["id"]
    response = client.delete(f"/categories/{category_id}", headers=admin_headers)
    assert response.status_code == 409