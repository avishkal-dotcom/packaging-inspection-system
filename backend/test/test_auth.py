# backend/tests/test_auth.py

class TestRegister:
    def test_register_success(self, client):
        response = client.post("/auth/register", json={
            "full_name": "New User",
            "email": "newuser@test.com",
            "password": "securepass123",
            "role": "inspector",
        })
        assert response.status_code == 201
        body = response.json()
        assert "access_token" in body
        assert body["user"]["email"] == "newuser@test.com"
        assert body["user"]["role"] == "inspector"

    def test_register_duplicate_email_rejected(self, client):
        payload = {
            "full_name": "First User",
            "email": "duplicate@test.com",
            "password": "securepass123",
            "role": "inspector",
        }
        first = client.post("/auth/register", json=payload)
        assert first.status_code == 201

        second = client.post("/auth/register", json=payload)
        assert second.status_code == 400

    def test_password_is_not_stored_in_plaintext(self, client, db_session):
        client.post("/auth/register", json={
            "full_name": "Check User",
            "email": "checkpw@test.com",
            "password": "my-actual-password",
            "role": "inspector",
        })
        from app.models.orm.user import User
        user = db_session.query(User).filter(User.email == "checkpw@test.com").first()
        assert user.password_hash != "my-actual-password"
        assert user.password_hash.startswith("$2b$")  # bcrypt hash prefix


class TestLogin:
    def _register(self, client, email="logintest@test.com", password="correctpassword"):
        client.post("/auth/register", json={
            "full_name": "Login Test",
            "email": email,
            "password": password,
            "role": "manager",
        })

    def test_login_success(self, client):
        self._register(client)
        response = client.post("/auth/login", json={
            "email": "logintest@test.com",
            "password": "correctpassword",
        })
        assert response.status_code == 200
        assert "access_token" in response.json()

    def test_login_wrong_password_rejected(self, client):
        self._register(client)
        response = client.post("/auth/login", json={
            "email": "logintest@test.com",
            "password": "wrongpassword",
        })
        assert response.status_code == 401

    def test_login_nonexistent_email_rejected(self, client):
        response = client.post("/auth/login", json={
            "email": "doesnotexist@test.com",
            "password": "anything",
        })
        assert response.status_code == 401

    def test_login_returns_role_in_token_payload(self, client):
        self._register(client)
        response = client.post("/auth/login", json={
            "email": "logintest@test.com",
            "password": "correctpassword",
        })
        from app.core.security import decode_access_token
        token = response.json()["access_token"]
        payload = decode_access_token(token)
        assert payload["role"] == "manager"
