def test_login_returns_token(client, admin_headers):
    response = client.post(
        "/auth/login", data={"username": "admin@test.com", "password": "password123"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password(client, admin_headers):
    response = client.post(
        "/auth/login", data={"username": "admin@test.com", "password": "wrong-password"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_me_requires_token(client):
    assert client.get("/auth/me").status_code == 401


def test_me_returns_current_user(client, admin_headers):
    response = client.get("/auth/me", headers=admin_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "admin@test.com"
    assert body["role"] == "admin"
    assert "hashed_password" not in body  # the schema must never leak this


def test_deactivated_user_token_stops_working(client, admin_headers, staff_headers):
    staff_id = client.get("/auth/me", headers=staff_headers).json()["id"]
    assert client.get("/auth/me", headers=staff_headers).status_code == 200

    response = client.patch(f"/users/{staff_id}", json={"is_active": False}, headers=admin_headers)
    assert response.status_code == 200

    assert client.get("/auth/me", headers=staff_headers).status_code == 401


def test_cannot_demote_last_admin(client, admin_headers):
    admin_id = client.get("/auth/me", headers=admin_headers).json()["id"]
    response = client.patch(f"/users/{admin_id}", json={"role": "staff"}, headers=admin_headers)
    assert response.status_code == 400
    assert "last active admin" in response.json()["detail"]