def login(client, email, password):
    return client.post("/auth/login", data={"username": email, "password": password})


def test_admin_creates_user_and_duplicate_is_rejected(client, admin_headers):
    payload = {
        "full_name": "New Staff",
        "email": "new@test.com",
        "password": "password123",
        "role": "staff",
    }
    assert client.post("/users", json=payload, headers=admin_headers).status_code == 201
    assert client.post("/users", json=payload, headers=admin_headers).status_code == 409


def test_login_email_is_case_insensitive(client, admin_headers):
    payload = {
        "full_name": "Mixed Case",
        "email": "Mixed@Test.com",
        "password": "password123",
        "role": "viewer",
    }
    assert client.post("/users", json=payload, headers=admin_headers).status_code == 201
    assert login(client, "mixed@test.com", "password123").status_code == 200


def test_admin_can_reset_password(client, admin_headers, staff_headers):
    staff_id = client.get("/auth/me", headers=staff_headers).json()["id"]

    response = client.post(
        f"/users/{staff_id}/reset-password",
        json={"new_password": "brand-new-pass"},
        headers=admin_headers,
    )
    assert response.status_code == 204
    assert login(client, "staff@test.com", "password123").status_code == 401
    assert login(client, "staff@test.com", "brand-new-pass").status_code == 200


def test_non_admin_cannot_reset_password(client, staff_headers, manager_headers):
    manager_id = client.get("/auth/me", headers=manager_headers).json()["id"]

    response = client.post(
        f"/users/{manager_id}/reset-password",
        json={"new_password": "brand-new-pass"},
        headers=staff_headers,
    )
    assert response.status_code == 403


def test_user_can_change_own_password(client, staff_headers):
    wrong = client.post(
        "/auth/change-password",
        json={"current_password": "not-the-password", "new_password": "another-pass1"},
        headers=staff_headers,
    )
    assert wrong.status_code == 400

    right = client.post(
        "/auth/change-password",
        json={"current_password": "password123", "new_password": "another-pass1"},
        headers=staff_headers,
    )
    assert right.status_code == 204
    assert login(client, "staff@test.com", "another-pass1").status_code == 200


def test_user_can_update_own_name(client, staff_headers):
    response = client.patch("/auth/me", json={"full_name": "Renamed Person"}, headers=staff_headers)
    assert response.status_code == 200
    assert client.get("/auth/me", headers=staff_headers).json()["full_name"] == "Renamed Person"