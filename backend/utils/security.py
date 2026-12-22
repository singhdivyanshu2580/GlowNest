import hashlib
import hmac
import secrets
from datetime import timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from flask import current_app, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from extensions import db
from models.user import UserSession, utc_now

# Argon2id password hasher (supports long passwords and passphrases without truncation)
_password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=2,
    hash_len=32,
    salt_len=16,
)

# Pre-computed dummy Argon2id hash used to equalize login timing when an email is unknown
_DUMMY_HASH = _password_hasher.hash("glownest-timing-mitigation-placeholder")


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(stored_hash: str, candidate_password: str) -> bool:
    """Verify a plaintext password against a stored Argon2id hash."""
    if not stored_hash or not candidate_password:
        return False
    try:
        return _password_hasher.verify(stored_hash, candidate_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def perform_dummy_hash_check(candidate_password: str) -> None:
    """Run Argon2id verification against a dummy hash to prevent user-enumeration timing leaks."""
    try:
        _password_hasher.verify(_DUMMY_HASH, candidate_password or "fallback")
    except (VerifyMismatchError, InvalidHashError):
        pass


def _hash_session_token(raw_token: str) -> str:
    """Compute SHA-256 hex digest of an opaque session token for safe server-side storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_user_session(user_id: int, previous_raw_token: str | None = None) -> tuple[str, UserSession]:
    """
    Create a fresh server-side session for the given user.
    If an existing session token was present, revoke it first (session ID regeneration).
    """
    if previous_raw_token:
        invalidate_session_token(previous_raw_token)

    raw_token = secrets.token_urlsafe(48)
    token_hash = _hash_session_token(raw_token)
    lifetime = int(current_app.config.get("SESSION_LIFETIME_SECONDS", 86400))
    now = utc_now()

    user_session = UserSession(
        session_token_hash=token_hash,
        user_id=user_id,
        created_at=now,
        expires_at=now + timedelta(seconds=lifetime),
        revoked_at=None,
    )
    db.session.add(user_session)
    db.session.commit()
    return raw_token, user_session


def get_active_session(raw_token: str | None) -> UserSession | None:
    """Look up a server-side session by raw cookie token and ensure it is active and unexpired."""
    if not raw_token:
        return None
    token_hash = _hash_session_token(raw_token)
    user_session = UserSession.query.filter_by(session_token_hash=token_hash).first()
    if not user_session or not user_session.is_valid:
        return None
    if not user_session.user or not user_session.user.is_active:
        return None
    return user_session


def invalidate_session_token(raw_token: str | None) -> bool:
    """Revoke a server-side session immediately so the cookie can no longer be used."""
    if not raw_token:
        return False
    token_hash = _hash_session_token(raw_token)
    user_session = UserSession.query.filter_by(session_token_hash=token_hash).first()
    if user_session and user_session.revoked_at is None:
        user_session.revoked_at = utc_now()
        db.session.commit()
        return True
    return False


def set_session_cookie(response, raw_token: str) -> None:
    """Attach the HTTP-only authentication session cookie to the response."""
    response.set_cookie(
        key=current_app.config["SESSION_COOKIE_NAME"],
        value=raw_token,
        max_age=int(current_app.config.get("SESSION_LIFETIME_SECONDS", 86400)),
        httponly=True,
        secure=bool(current_app.config.get("SESSION_COOKIE_SECURE", False)),
        samesite=current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax"),
        path="/",
    )


def clear_session_cookie(response) -> None:
    """Expire and remove the HTTP-only authentication session cookie."""
    response.delete_cookie(
        key=current_app.config["SESSION_COOKIE_NAME"],
        path="/",
        httponly=True,
        secure=bool(current_app.config.get("SESSION_COOKIE_SECURE", False)),
        samesite=current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax"),
    )


def _get_csrf_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="glownest-csrf-v1")


def generate_csrf_token() -> str:
    """Generate a signed timed CSRF token."""
    serializer = _get_csrf_serializer()
    return serializer.dumps({"nonce": secrets.token_urlsafe(24)})


def set_csrf_cookie(response, token: str) -> None:
    """Set the double-submit CSRF cookie readable by the same-origin frontend."""
    response.set_cookie(
        key=current_app.config["CSRF_COOKIE_NAME"],
        value=token,
        max_age=int(current_app.config.get("CSRF_TOKEN_MAX_AGE", 86400)),
        httponly=False,
        secure=bool(current_app.config.get("SESSION_COOKIE_SECURE", False)),
        samesite=current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax"),
        path="/",
    )


def verify_csrf_request() -> bool:
    """
    Validate double-submit CSRF cookie + X-CSRF-Token header and verify HMAC signature.
    """
    cookie_name = current_app.config["CSRF_COOKIE_NAME"]
    cookie_token = request.cookies.get(cookie_name)
    header_token = request.headers.get("X-CSRF-Token")

    if not cookie_token or not header_token:
        return False
    if not hmac.compare_digest(cookie_token, header_token):
        return False

    serializer = _get_csrf_serializer()
    max_age = int(current_app.config.get("CSRF_TOKEN_MAX_AGE", 86400))
    try:
        serializer.loads(header_token, max_age=max_age)
        return True
    except (BadSignature, SignatureExpired):
        return False
