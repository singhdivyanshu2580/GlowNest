from functools import wraps

from flask import Blueprint, current_app, g, jsonify, make_response, request
from sqlalchemy.exc import IntegrityError, OperationalError, ProgrammingError, SQLAlchemyError

from extensions import db, limiter
from models.user import User
from utils.security import (
    clear_session_cookie,
    create_user_session,
    generate_csrf_token,
    get_active_session,
    hash_password,
    invalidate_session_token,
    perform_dummy_hash_check,
    set_csrf_cookie,
    set_session_cookie,
    verify_csrf_request,
    verify_password,
)
from utils.validators import validate_login_payload, validate_signup_payload

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _json_error(message: str, status_code: int, errors: dict | None = None):
    payload: dict = {"success": False, "message": message}
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status_code


def _is_missing_schema_error(exc: SQLAlchemyError) -> bool:
    if isinstance(exc, ProgrammingError):
        return True
    msg = str(exc).lower()
    return "no such table" in msg or "doesn't exist" in msg


def _handle_db_exception(exc: SQLAlchemyError):
    """Rollback failed DB transaction, log technical details, and return safe JSON error."""
    db.session.rollback()
    if _is_missing_schema_error(exc):
        current_app.logger.error("Database schema error: %s", exc)
        return _json_error(
            "Database schema is not initialized. Please run database migrations and try again.",
            500,
        )
    if isinstance(exc, OperationalError):
        current_app.logger.error("Database connection failure: %s", exc)
        return _json_error(
            "Database service is currently unavailable. Please verify MySQL is running and try again.",
            503,
        )
    current_app.logger.exception("Unexpected database error during authentication request.")
    return _json_error("An unexpected server error occurred. Please try again.", 500)


def login_required(view_func):
    """Decorator protecting backend routes with server-side HTTP-only session validation."""

    @wraps(view_func)
    def wrapped(*args, **kwargs):
        cookie_name = current_app.config["SESSION_COOKIE_NAME"]
        raw_token = request.cookies.get(cookie_name)
        try:
            user_session = get_active_session(raw_token)
        except SQLAlchemyError as exc:
            return _handle_db_exception(exc)

        if not user_session:
            response = make_response(
                jsonify({"success": False, "message": "Authentication required."}),
                401,
            )
            if raw_token:
                clear_session_cookie(response)
            return response

        g.current_user = user_session.user
        g.current_session = user_session
        return view_func(*args, **kwargs)

    return wrapped


@auth_bp.get("/csrf")
def get_csrf_token():
    """Issue a signed double-submit CSRF token for browser state-changing requests."""
    token = generate_csrf_token()
    response = make_response(
        jsonify({"success": True, "csrfToken": token}),
        200,
    )
    set_csrf_cookie(response, token)
    return response


@auth_bp.post("/signup")
@limiter.limit(lambda: current_app.config.get("RATELIMIT_SIGNUP", "5 per minute"))
def signup():
    """Register a new GlowNest user account with email and Argon2id-hashed password."""
    if not verify_csrf_request():
        return _json_error("Security token expired or invalid. Please refresh and try again.", 403)

    payload = request.get_json(silent=True)
    if payload is None:
        return _json_error("Invalid JSON request body.", 400)

    cleaned, errors = validate_signup_payload(payload)
    if errors:
        first_message = next(iter(errors.values()))
        return _json_error(first_message, 400, errors=errors)

    email = cleaned["email"]
    password = cleaned["password"]

    try:
        existing_user = User.query.filter_by(email=email).first()
    except SQLAlchemyError as exc:
        return _handle_db_exception(exc)

    if existing_user is not None:
        return _json_error(
            "Unable to create an account with these details.",
            409,
            errors={"email": "Unable to create an account with these details."},
        )

    password_hash = hash_password(password)
    new_user = User(
        email=email,
        password_hash=password_hash,
        is_active=True,
    )

    try:
        db.session.add(new_user)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return _json_error(
            "Unable to create an account with these details.",
            409,
            errors={"email": "Unable to create an account with these details."},
        )
    except SQLAlchemyError as exc:
        return _handle_db_exception(exc)

    return jsonify(
        {
            "success": True,
            "message": "Account created successfully. Please log in to continue.",
            "user": new_user.to_safe_dict(),
        }
    ), 201


@auth_bp.post("/login")
@limiter.limit(lambda: current_app.config.get("RATELIMIT_LOGIN", "10 per minute"))
def login():
    """Authenticate a user, regenerate server-side session ID, and set HTTP-only cookie."""
    if not verify_csrf_request():
        return _json_error("Security token expired or invalid. Please refresh and try again.", 403)

    payload = request.get_json(silent=True)
    if payload is None:
        return _json_error("Invalid JSON request body.", 400)

    cleaned, errors = validate_login_payload(payload)
    if errors:
        first_message = next(iter(errors.values()))
        return _json_error(first_message, 400, errors=errors)

    email = cleaned["email"]
    password = cleaned["password"]

    try:
        user = User.query.filter_by(email=email).first()
    except SQLAlchemyError as exc:
        return _handle_db_exception(exc)

    if user is None or not user.is_active:
        perform_dummy_hash_check(password)
        return _json_error("Invalid email or password.", 401)

    if not verify_password(user.password_hash, password):
        return _json_error("Invalid email or password.", 401)

    previous_token = request.cookies.get(current_app.config["SESSION_COOKIE_NAME"])
    try:
        raw_session_token, _ = create_user_session(user.id, previous_raw_token=previous_token)
    except SQLAlchemyError as exc:
        return _handle_db_exception(exc)

    new_csrf_token = generate_csrf_token()

    response = make_response(
        jsonify(
            {
                "success": True,
                "message": "Logged in successfully.",
                "user": user.to_safe_dict(),
                "csrfToken": new_csrf_token,
            }
        ),
        200,
    )
    set_session_cookie(response, raw_session_token)
    set_csrf_cookie(response, new_csrf_token)
    return response


@auth_bp.post("/logout")
def logout():
    """Invalidate the active server-side session and clear the HTTP-only session cookie."""
    if not verify_csrf_request():
        return _json_error("Security token expired or invalid. Please refresh and try again.", 403)

    cookie_name = current_app.config["SESSION_COOKIE_NAME"]
    raw_token = request.cookies.get(cookie_name)
    try:
        invalidate_session_token(raw_token)
    except SQLAlchemyError as exc:
        current_app.logger.warning("Failed to revoke session during logout: %s", exc)
        db.session.rollback()

    fresh_csrf = generate_csrf_token()
    response = make_response(
        jsonify(
            {
                "success": True,
                "message": "Logged out successfully.",
                "csrfToken": fresh_csrf,
            }
        ),
        200,
    )
    clear_session_cookie(response)
    set_csrf_cookie(response, fresh_csrf)
    return response


@auth_bp.get("/me")
@login_required
def me():
    """Return the currently authenticated user's non-sensitive profile data."""
    return jsonify(
        {
            "success": True,
            "user": g.current_user.to_safe_dict(),
        }
    ), 200
