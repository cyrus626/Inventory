def prepare(client, data, admin_headers, quantity=50):
    """Give the test product a cost of 100.00 (it sells at 150.00) and put stock in Main."""
    product_id = data["product"]["id"]
    client.patch(f"/products/{product_id}", json={"cost_price": "100.00"}, headers=admin_headers)
    response = client.post(
        "/stock/receive",
        json={"product_id": product_id, "warehouse_id": data["w1"]["id"], "quantity": quantity},
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text


def sale_payload(data, quantity=3, **extra):
    payload = {
        "warehouse_id": data["w1"]["id"],
        "items": [{"product_id": data["product"]["id"], "quantity": quantity}],
    }
    payload.update(extra)
    return payload


def make_sale(client, data, headers, quantity=3, **extra):
    response = client.post("/sales", json=sale_payload(data, quantity, **extra), headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def stock_level(client, headers, data, warehouse="w1"):
    response = client.get(
        "/stock/levels",
        params={"product_id": data["product"]["id"], "warehouse_id": data[warehouse]["id"]},
        headers=headers,
    )
    items = response.json()["items"]
    return items[0]["quantity"] if items else 0