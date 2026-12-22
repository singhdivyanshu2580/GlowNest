from datetime import timedelta

from sqlalchemy.exc import OperationalError

from app import create_app
from extensions import db
from models.user import User, UserSession, utc_now


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json() == {"success": True, "status": "ok"}

    db_res = client.get("/api/health/db")
    assert db_res.status_code == 200
    assert db_res.get_json() == {"success": True, "status": "ok", "database": "ready"}


def test_signup_success_normalizes_email_and_hashes_password(app, client, csrf_headers):
    headers = csrf_headers()
    payload = {
        "email": "  GlowUser@Example.COM  ",
        "password": "StrongPassphrase!2026WithExtraLengthBeyond72Bytes_1234567890_ABCDEFGHIJKLMN",
        "confirmPassword": "StrongPassphrase!2026WithExtraLengthBeyond72Bytes_1234567890_ABCDEFGHIJKLMN",
    }
    res = client.post("/api/auth/signup", json=payload, headers=headers)
    assert res.status_code == 201
    body = res.get_json()
    assert body["success"] is True
    assert body["user"]["email"] == "glowuser@example.com"
    assert "password" not in body["user"]
    assert "password_hash" not in body["user"]

    with app.app_context():
        user = User.query.filter_by(email="glowuser@example.com").first()
        assert user is not None
        assert user.password_hash.startswith("$argon2id$")
        assert user.password_hash != payload["password"]
        assert user.is_active is True

        # Verify long password wasn't silently truncated at 72 bytes
        client.post(
            "/api/auth/login",
            json={
                "email": "glowuser@example.com",
                "password": payload["password"][:-1] + "X",
            },
            headers=csrf_headers(),
        )
        # Verify the wrong last character does NOT log in
        me_res = client.get("/api/auth/me")
        assert me_res.status_code == 401


def test_signup_rejects_duplicate_email_regardless_of_case(client, csrf_headers):
    payload = {
        "email": "duplicate@example.com",
        "password": "ValidPassword123",
        "confirmPassword": "ValidPassword123",
    }
    first = client.post("/api/auth/signup", json=payload, headers=csrf_headers())
    assert first.status_code == 201

    second = client.post(
        "/api/auth/signup",
        json={
            "email": "  DUPLICATE@example.com ",
            "password": "AnotherValidPassword123",
            "confirmPassword": "AnotherValidPassword123",
        },
        headers=csrf_headers(),
    )
    assert second.status_code == 409
    body = second.get_json()
    assert body["success"] is False
    assert body["message"] == "Unable to create an account with these details."


def test_signup_validation_errors(client, csrf_headers):
    # Empty fields
    res_empty = client.post("/api/auth/signup", json={}, headers=csrf_headers())
    assert res_empty.status_code == 400
    assert "email" in res_empty.get_json()["errors"]
    assert "password" in res_empty.get_json()["errors"]
    assert "confirmPassword" in res_empty.get_json()["errors"]

    # Invalid email
    res_email = client.post(
        "/api/auth/signup",
        json={
            "email": "not-an-email",
            "password": "ValidPassword123",
            "confirmPassword": "ValidPassword123",
        },
        headers=csrf_headers(),
    )
    assert res_email.status_code == 400
    assert res_email.get_json()["errors"]["email"] == "Please enter a valid email address."

    # Short password
    res_short = client.post(
        "/api/auth/signup",
        json={
            "email": "short@example.com",
            "password": "short",
            "confirmPassword": "short",
        },
        headers=csrf_headers(),
    )
    assert res_short.status_code == 400
    assert res_short.get_json()["errors"]["password"] == "Password must contain at least 8 characters."

    # Mismatched confirm password
    res_mismatch = client.post(
        "/api/auth/signup",
        json={
            "email": "mismatch@example.com",
            "password": "ValidPassword123",
            "confirmPassword": "DifferentPassword123",
        },
        headers=csrf_headers(),
    )
    assert res_mismatch.status_code == 400
    assert res_mismatch.get_json()["errors"]["confirmPassword"] == "Passwords do not match."


def test_csrf_protection_blocks_requests_without_token(client):
    res = client.post(
        "/api/auth/signup",
        json={
            "email": "nocsrf@example.com",
            "password": "ValidPassword123",
            "confirmPassword": "ValidPassword123",
        },
    )
    assert res.status_code == 403


def test_login_session_lifecycle_regeneration_and_logout(app, client, csrf_headers):
    # Register user
    client.post(
        "/api/auth/signup",
        json={
            "email": "member@example.com",
            "password": "MySecurePassword123",
            "confirmPassword": "MySecurePassword123",
        },
        headers=csrf_headers(),
    )

    # Wrong password rejected generically
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "member@example.com", "password": "WrongPassword123"},
        headers=csrf_headers(),
    )
    assert bad_login.status_code == 401
    assert bad_login.get_json()["message"] == "Invalid email or password."

    # Unknown email rejected generically
    unknown_login = client.post(
        "/api/auth/login",
        json={"email": "unknown@example.com", "password": "MySecurePassword123"},
        headers=csrf_headers(),
    )
    assert unknown_login.status_code == 401
    assert unknown_login.get_json()["message"] == "Invalid email or password."

    # Protected routes fail before login
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/dashboard").status_code == 401

    # Valid login sets HTTP-only cookie
    login_res = client.post(
        "/api/auth/login",
        json={"email": "  MEMBER@Example.com ", "password": "MySecurePassword123"},
        headers=csrf_headers(),
    )
    assert login_res.status_code == 200
    assert login_res.get_json()["user"]["email"] == "member@example.com"
    set_cookie_header = login_res.headers.getlist("Set-Cookie")
    session_cookie_header = next(c for c in set_cookie_header if "glownest_session=" in c)
    assert "HttpOnly" in session_cookie_header
    assert "SameSite=Lax" in session_cookie_header

    first_cookie = client.get_cookie("glownest_session").value

    # Authenticated /api/auth/me and /api/dashboard succeed
    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.get_json()["user"]["email"] == "member@example.com"

    dash_res = client.get("/api/dashboard")
    assert dash_res.status_code == 200

    # Re-login regenerates session identifier and revokes prior session
    relogin_res = client.post(
        "/api/auth/login",
        json={"email": "member@example.com", "password": "MySecurePassword123"},
        headers=csrf_headers(),
    )
    assert relogin_res.status_code == 200
    second_cookie = client.get_cookie("glownest_session").value
    assert second_cookie != first_cookie

    with app.app_context():
        sessions = UserSession.query.order_by(UserSession.id.asc()).all()
        assert len(sessions) == 2
        assert sessions[0].revoked_at is not None
        assert sessions[1].revoked_at is None

    # Logout invalidates active session and blocks subsequent /api/auth/me
    logout_res = client.post("/api/auth/logout", headers=csrf_headers())
    assert logout_res.status_code == 200
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/dashboard").status_code == 401


def test_expired_session_is_rejected(app, client, csrf_headers):
    client.post(
        "/api/auth/signup",
        json={
            "email": "expired@example.com",
            "password": "ValidPassword123",
            "confirmPassword": "ValidPassword123",
        },
        headers=csrf_headers(),
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": "expired@example.com", "password": "ValidPassword123"},
        headers=csrf_headers(),
    )
    assert login_res.status_code == 200

    with app.app_context():
        sess = UserSession.query.first()
        sess.expires_at = utc_now() - timedelta(minutes=5)
        db.session.commit()

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 401


def test_rate_limiting_enforced_when_enabled():
    app = create_app("testing")
    app.config["RATELIMIT_ENABLED"] = True
    app.config["RATELIMIT_LOGIN"] = "2 per minute"
    # Re-initialize limiter state for this test app
    from extensions import limiter

    limiter.enabled = True
    with app.app_context():
        db.create_all()
        test_client = app.test_client()
        csrf_res = test_client.get("/api/auth/csrf")
        headers = {"X-CSRF-Token": csrf_res.get_json()["csrfToken"]}

        r1 = test_client.post("/api/auth/login", json={"email": "a@b.com", "password": "wrongpassword"}, headers=headers)
        r2 = test_client.post("/api/auth/login", json={"email": "a@b.com", "password": "wrongpassword"}, headers=headers)
        r3 = test_client.post("/api/auth/login", json={"email": "a@b.com", "password": "wrongpassword"}, headers=headers)
        assert r1.status_code == 401
        assert r2.status_code == 401
        assert r3.status_code == 429

        db.session.remove()
        db.drop_all()
    limiter.enabled = False


def test_database_connection_failure_returns_safe_json_in_debug_mode(monkeypatch):
    app = create_app("testing")
    app.debug = True
    with app.app_context():
        test_client = app.test_client()
        csrf_res = test_client.get("/api/auth/csrf")
        headers = {"X-CSRF-Token": csrf_res.get_json()["csrfToken"]}

        def _raise_operational_error(*_args, **_kwargs):
            raise OperationalError("SELECT 1", {}, Exception("Connection refused"))

        monkeypatch.setattr(db.session, "execute", _raise_operational_error)
        health_res = test_client.get("/api/health/db")
        assert health_res.status_code == 503
        assert health_res.get_json()["database"] == "unavailable"

        # Simulate OperationalError on User query during signup
        class _BrokenQuery:
            def filter_by(self, **_kwargs):
                raise OperationalError("SELECT", {}, Exception("Can't connect to MySQL server"))

        monkeypatch.setattr(User, "query", _BrokenQuery())
        signup_res = test_client.post(
            "/api/auth/signup",
            json={
                "email": "dberror@example.com",
                "password": "ValidPassword123",
                "confirmPassword": "ValidPassword123",
            },
            headers=headers,
        )
        assert signup_res.status_code == 503
        body = signup_res.get_json()
        assert body["success"] is False
        assert "Database service is currently unavailable" in body["message"]


def test_unmigrated_database_returns_safe_json_error():
    app = create_app("testing")
    app.debug = True
    with app.app_context():
        # Intentionally do NOT call db.create_all() so users table is missing
        test_client = app.test_client()
        csrf_res = test_client.get("/api/auth/csrf")
        headers = {"X-CSRF-Token": csrf_res.get_json()["csrfToken"]}

        signup_res = test_client.post(
            "/api/auth/signup",
            json={
                "email": "notable@example.com",
                "password": "ValidPassword123",
                "confirmPassword": "ValidPassword123",
            },
            headers=headers,
        )
        assert signup_res.status_code == 500
        body = signup_res.get_json()
        assert body["success"] is False
        assert "Database schema is not initialized" in body["message"]
