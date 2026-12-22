import hmac
from email_validator import EmailNotValidError, validate_email

MIN_PASSWORD_LENGTH = 8
MAX_EMAIL_LENGTH = 255


def normalize_email(raw_email: str | None) -> str:
    """Strip surrounding whitespace and lowercase email for consistent lookups."""
    if not isinstance(raw_email, str):
        return ""
    return raw_email.strip().lower()


def is_valid_email(email: str) -> bool:
    """Validate email syntax and length without performing live DNS lookups."""
    if not email or len(email) > MAX_EMAIL_LENGTH:
        return False
    try:
        validate_email(email, check_deliverability=False)
        return True
    except EmailNotValidError:
        return False


def validate_signup_payload(payload: dict | None) -> tuple[dict, dict]:
    """
    Validate Sign Up fields (email, password, confirmPassword).
    Returns (cleaned_data, field_errors).
    """
    data = payload if isinstance(payload, dict) else {}
    errors: dict[str, str] = {}

    email = normalize_email(data.get("email"))
    password = data.get("password")
    confirm_password = data.get("confirmPassword")
    if confirm_password is None:
        confirm_password = data.get("confirm_password")

    if not email or not is_valid_email(email):
        errors["email"] = "Please enter a valid email address."

    if not isinstance(password, str) or len(password) < MIN_PASSWORD_LENGTH:
        errors["password"] = "Password must contain at least 8 characters."

    if not isinstance(confirm_password, str) or not confirm_password:
        errors["confirmPassword"] = "Please confirm your password."
    elif isinstance(password, str) and not hmac.compare_digest(password, confirm_password):
        errors["confirmPassword"] = "Passwords do not match."

    return {"email": email, "password": password or ""}, errors


def validate_login_payload(payload: dict | None) -> tuple[dict, dict]:
    """
    Validate Login fields (email, password).
    Returns (cleaned_data, field_errors).
    """
    data = payload if isinstance(payload, dict) else {}
    errors: dict[str, str] = {}

    email = normalize_email(data.get("email"))
    password = data.get("password")

    if not email or not is_valid_email(email):
        errors["email"] = "Please enter a valid email address."

    if not isinstance(password, str) or len(password) == 0:
        errors["password"] = "Password is required."

    return {"email": email, "password": password or ""}, errors
