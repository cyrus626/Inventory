import pytest


def stock_payload(data, quantity=5):
    return {
        "product_id": data["product"]["id"],
        "warehouse_id": data["w1"]["id"],
        "quantity": quantity,
    }


def test_no_token_is_rejected(client):
    assert client.get("/products").status_code == 401


@pytest.mark.parametrize("role", ["manager", "staff", "viewer"])
def test_only_admin_can_list_users(client, request, role):
    headers = request.getfixturevalue(f"{role}_headers")
    assert client.get("/users", headers=headers).status_code == 403


def test_viewer_can_read_but_not_write(client, viewer_headers):
    assert client.get("/products", headers=viewer_headers).status_code == 200
    assert client.get("/stock/levels", headers=viewer_headers).status_code == 200
    response = client.post("/categories", json={"name": "Nope"}, headers=viewer_headers)
    assert response.status_code == 403


def test_staff_cannot_create_categories(client, staff_headers):
    assert client.get("/categories", headers=staff_headers).status_code == 200
    response = client.post("/categories", json={"name": "Nope"}, headers=staff_headers)
    assert response.status_code == 403


def test_manager_can_create_categories(client, manager_headers):
    response = client.post("/categories", json={"name": "Hardware"}, headers=manager_headers)
    assert response.status_code == 201


def test_staff_can_receive_but_not_adjust(client, staff_headers, data):
    received = client.post("/stock/receive", json=stock_payload(data), headers=staff_headers)
    assert received.status_code == 201

    adjust = {
        "product_id": data["product"]["id"],
        "warehouse_id": data["w1"]["id"],
        "counted_quantity": 3,
        "note": "recount",
    }
    assert client.post("/stock/adjust", json=adjust, headers=staff_headers).status_code == 403


def test_viewer_cannot_change_stock(client, viewer_headers, data):
    response = client.post("/stock/issue", json=stock_payload(data), headers=viewer_headers)
    assert response.status_code == 403