from decimal import Decimal, InvalidOperation

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.profile import UserProfile
from routes.auth import login_required
from utils.security import verify_csrf_request

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")

VALID_GENDERS = {"Male", "Female", "Other", "Prefer not to say"}
VALID_PRODUCT_GENDER_PREFS = {
    "Products marketed for men",
    "Products marketed for women",
    "Unisex products",
    "No preference",
}


def _clean_str(val) -> str | None:
    if not isinstance(val, str):
        return None
    stripped = val.strip()
    return stripped if stripped else None


def _clean_str_list(val) -> list[str]:
    if not isinstance(val, list):
        return []
    seen = set()
    cleaned = []
    for item in val:
        if isinstance(item, str):
            s = item.strip()
            if s and s not in seen:
                seen.add(s)
                cleaned.append(s)
    return cleaned


def _parse_budget(val) -> tuple[Decimal | None, bool]:
    if val is None or val == "":
        return None, True
    try:
        dec = Decimal(str(val)).quantize(Decimal("0.01"))
        if dec < Decimal("0.00"):
            return None, False
        return dec, True
    except (InvalidOperation, ValueError, TypeError):
        return None, False


def _empty_profile_payload(user) -> dict:
    return {
        "id": None,
        "userId": user.id,
        "fullName": "",
        "age": None,
        "gender": "",
        "preferredCategories": [],
        "faceSkinType": "",
        "faceConcerns": [],
        "preferredFaceProducts": [],
        "hairType": "",
        "scalpType": "",
        "hairConcerns": [],
        "preferredHairProducts": [],
        "bodySkinType": "",
        "bodyConcerns": [],
        "preferredBodyProducts": [],
        "minBudget": None,
        "maxBudget": None,
        "budgetPreset": "",
        "preferredBrands": [],
        "productGenderPreference": "",
        "allergies": "",
        "avoidIngredients": "",
        "additionalPreferences": {
            "sensitiveHistory": False,
            "fragranceFree": False,
            "sulphateFree": False,
            "parabenFree": False,
            "vegan": False,
            "crueltyFree": False,
        },
        "additionalRequirements": "",
        "profileCompleted": False,
        "completionPercentage": 0,
        "answeredCount": 0,
        "totalApplicable": 7,
        "createdAt": None,
        "updatedAt": None,
    }


@profile_bp.get("")
@profile_bp.get("/")
@login_required
def get_profile():
    """Return the authenticated user's saved profile and completion metrics."""
    try:
        profile = UserProfile.query.filter_by(user_id=g.current_user.id).first()
        payload = profile.to_dict() if profile else _empty_profile_payload(g.current_user)
        return jsonify(
            {
                "success": True,
                "email": g.current_user.email,
                "accountCreatedAt": g.current_user.created_at.isoformat() + "Z"
                if g.current_user.created_at
                else None,
                "profile": payload,
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch user profile: %s", exc)
        return jsonify({"success": False, "message": "Unable to load profile right now."}), 500


@profile_bp.get("/completion")
@login_required
def get_profile_completion():
    """Return dynamic profile completion percentage for the authenticated user."""
    try:
        profile = UserProfile.query.filter_by(user_id=g.current_user.id).first()
        if not profile:
            return jsonify(
                {
                    "success": True,
                    "completionPercentage": 0,
                    "answeredCount": 0,
                    "totalApplicable": 7,
                    "profileCompleted": False,
                }
            ), 200
        stats = profile.calculate_completion()
        return jsonify({"success": True, **stats}), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch profile completion: %s", exc)
        return jsonify({"success": False, "message": "Unable to load profile completion."}), 500


@profile_bp.post("")
@profile_bp.post("/")
@profile_bp.put("")
@profile_bp.put("/")
@login_required
def save_profile():
    """Create or update the authenticated user's profile preferences."""
    if not verify_csrf_request():
        return jsonify({"success": False, "message": "Security token expired or invalid. Please refresh and try again."}), 403

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"success": False, "message": "Invalid JSON request body."}), 400

    errors: dict[str, str] = {}

    raw_age = payload.get("age")
    parsed_age = None
    if raw_age is not None and str(raw_age).strip() != "":
        try:
            parsed_age = int(raw_age)
            if parsed_age < 10 or parsed_age > 120:
                errors["age"] = "Please enter a valid age between 10 and 120."
        except (ValueError, TypeError):
            errors["age"] = "Please enter a valid numeric age."

    gender = _clean_str(payload.get("gender"))
    if gender and gender not in VALID_GENDERS:
        errors["gender"] = "Please select a valid gender option."

    product_gender_pref = _clean_str(payload.get("productGenderPreference"))
    if product_gender_pref and product_gender_pref not in VALID_PRODUCT_GENDER_PREFS:
        errors["productGenderPreference"] = "Please select a valid product gender preference."

    min_budget, ok_min = _parse_budget(payload.get("minBudget"))
    max_budget, ok_max = _parse_budget(payload.get("maxBudget"))
    if not ok_min or not ok_max:
        errors["budget"] = "Budget values must be valid non-negative numbers."
    elif min_budget is not None and max_budget is not None and min_budget > max_budget:
        errors["budget"] = "Minimum budget cannot exceed maximum budget."

    if errors:
        first_msg = next(iter(errors.values()))
        return jsonify({"success": False, "message": first_msg, "errors": errors}), 400

    try:
        profile = UserProfile.query.filter_by(user_id=g.current_user.id).first()
        if profile is None:
            profile = UserProfile(user_id=g.current_user.id)
            db.session.add(profile)

        profile.full_name = _clean_str(payload.get("fullName"))
        profile.age = parsed_age
        profile.gender = gender
        profile.preferred_categories = _clean_str_list(payload.get("preferredCategories"))

        profile.face_skin_type = _clean_str(payload.get("faceSkinType"))
        profile.face_concerns = _clean_str_list(payload.get("faceConcerns"))
        profile.preferred_face_products = _clean_str_list(payload.get("preferredFaceProducts"))

        profile.hair_type = _clean_str(payload.get("hairType"))
        profile.scalp_type = _clean_str(payload.get("scalpType"))
        profile.hair_concerns = _clean_str_list(payload.get("hairConcerns"))
        profile.preferred_hair_products = _clean_str_list(payload.get("preferredHairProducts"))

        profile.body_skin_type = _clean_str(payload.get("bodySkinType"))
        profile.body_concerns = _clean_str_list(payload.get("bodyConcerns"))
        profile.preferred_body_products = _clean_str_list(payload.get("preferredBodyProducts"))

        profile.min_budget = min_budget
        profile.max_budget = max_budget
        profile.preferred_brands = _clean_str_list(payload.get("preferredBrands"))
        profile.product_gender_preference = product_gender_pref

        profile.allergies = _clean_str(payload.get("allergies"))
        profile.avoid_ingredients = _clean_str(payload.get("avoidIngredients"))
        profile.additional_requirements = _clean_str(payload.get("additionalRequirements"))

        raw_prefs = payload.get("additionalPreferences")
        prefs = raw_prefs if isinstance(raw_prefs, dict) else {}
        profile.additional_preferences = {
            "budgetPreset": _clean_str(payload.get("budgetPreset")) or "",
            "sensitiveHistory": bool(prefs.get("sensitiveHistory", False)),
            "fragranceFree": bool(prefs.get("fragranceFree", False)),
            "sulphateFree": bool(prefs.get("sulphateFree", False)),
            "parabenFree": bool(prefs.get("parabenFree", False)),
            "vegan": bool(prefs.get("vegan", False)),
            "crueltyFree": bool(prefs.get("crueltyFree", False)),
        }

        completion = profile.calculate_completion()
        mark_completed = bool(payload.get("markCompleted", False))
        profile.profile_completed = mark_completed or (completion["completionPercentage"] == 100)

        db.session.commit()

        return jsonify(
            {
                "success": True,
                "message": "Profile saved successfully.",
                "profile": profile.to_dict(),
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to save user profile: %s", exc)
        return jsonify({"success": False, "message": "Unable to save profile right now."}), 500
