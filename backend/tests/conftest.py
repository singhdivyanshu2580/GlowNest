import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from extensions import db  # noqa: E402


@pytest.fixture()
def app():
    application = create_app("testing")
    with application.app_context():
        db.create_all()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def csrf_headers(client):
    """Fetch a fresh CSRF cookie + token header for state-changing test requests."""
    def _get_headers():
        res = client.get("/api/auth/csrf")
        assert res.status_code == 200
        token = res.get_json()["csrfToken"]
        return {"X-CSRF-Token": token}

    return _get_headers
