from decimal import Decimal, InvalidOperation

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy import func, or_
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.product import Product
from models.profile import UserProfile
from routes.auth import login_required
from utils.product_matching import (
    normalize_gender_filter,
    normalize_subcategory,
    product_matches_concerns,
    product_matches_suitable_types,
    tokenize_csv_field,
)

user_products_bp = Blueprint("user_products", __name__, url_prefix="/api/user/products")

CATEGORY_SLUG_MAP = {
    "all": None,
    "all-products": None,
    "face-care": "Face Care",
    "face care": "Face Care",
    "face": "Face Care",
    "hair-care": "Hair Care",
    "hair care": "Hair Care",
    "hair": "Hair Care",
    "body-care": "Body Care",
    "body care": "Body Care",
    "body": "Body Care",
}

SORT_OPTIONS = {
    "default": Product.id.asc(),
    "name_asc": Product.product_name.asc(),
    "name_desc": Product.product_name.desc(),
    "price_asc": Product.price.asc(),
    "price_desc": Product.price.desc(),
}


def _parse_int(raw, default: int, minimum: int = 1, maximum: int = 10000) -> int:
    if raw is None or raw == "":
        return default
    try:
        val = int(raw)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(val, maximum))


def _parse_decimal(raw) -> Decimal | None:
    if raw is None or str(raw).strip() == "":
        return None
    try:
        dec = Decimal(str(raw)).quantize(Decimal("0.01"))
        return dec if dec >= Decimal("0.00") else None
    except (InvalidOperation, ValueError, TypeError):
        return None


def _get_multi_param(name: str) -> list[str]:
    values = request.args.getlist(name)
    result: list[str] = []
    for raw in values:
        for part in raw.split("|"):
            s = part.strip()
            if s:
                result.append(s)
    return result


def _resolve_category(raw_category: str | None) -> tuple[bool, str | None]:
    """Return (is_valid, normalized_category_or_None)."""
    if raw_category is None or raw_category.strip() == "":
        return True, None
    key = raw_category.strip().lower()
    if key in CATEGORY_SLUG_MAP:
        return True, CATEGORY_SLUG_MAP[key]
    return False, None


@user_products_bp.get("/categories")
@login_required
def get_category_counts():
    """Return live product counts per category from MySQL."""
    try:
        rows = (
            db.session.query(Product.category, func.count(Product.id))
            .group_by(Product.category)
            .all()
        )
        counts = {cat: count for cat, count in rows}
        total = sum(counts.values())
        return jsonify(
            {
                "success": True,
                "categories": [
                    {
                        "slug": "all",
                        "name": "All Products",
                        "count": total,
                        "route": "/dashboard/products",
                    },
                    {
                        "slug": "face-care",
                        "name": "Face Care",
                        "count": counts.get("Face Care", 0),
                        "route": "/dashboard/products/face-care",
                    },
                    {
                        "slug": "hair-care",
                        "name": "Hair Care",
                        "count": counts.get("Hair Care", 0),
                        "route": "/dashboard/products/hair-care",
                    },
                    {
                        "slug": "body-care",
                        "name": "Body Care",
                        "count": counts.get("Body Care", 0),
                        "route": "/dashboard/products/body-care",
                    },
                ],
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch category counts: %s", exc)
        return jsonify({"success": False, "message": "Unable to load product categories."}), 500


@user_products_bp.get("/filters")
@login_required
def get_filter_options():
    """Return dynamic filter options retrieved directly from MySQL products table."""
    valid_cat, category_name = _resolve_category(request.args.get("category"))
    if not valid_cat:
        return jsonify({"success": False, "message": "Invalid product category."}), 400

    try:
        base_query = Product.query
        if category_name:
            base_query = base_query.filter(Product.category == category_name)

        min_price, max_price = (
            base_query.with_entities(func.min(Product.price), func.max(Product.price)).one()
        )

        brands = sorted(
            {
                row[0].strip()
                for row in base_query.with_entities(Product.brand).distinct().all()
                if row[0] and row[0].strip()
            }
        )
        subcategories = sorted(
            {
                row[0].strip()
                for row in base_query.with_entities(Product.subcategory).distinct().all()
                if row[0] and row[0].strip()
            }
        )
        genders = sorted(
            {
                row[0].strip()
                for row in base_query.with_entities(Product.gender).distinct().all()
                if row[0] and row[0].strip()
            }
        )

        raw_types = base_query.with_entities(Product.suitable_type).distinct().all()
        suitable_types = sorted(
            {
                token.title() if token != "all types" else "All types"
                for (val,) in raw_types
                if val
                for token in tokenize_csv_field(val)
            }
        )

        raw_concerns = base_query.with_entities(Product.concern).distinct().all()
        concerns = sorted(
            {
                token.capitalize()
                for (val,) in raw_concerns
                if val
                for token in tokenize_csv_field(val)
            }
        )

        return jsonify(
            {
                "success": True,
                "category": category_name or "All Products",
                "filters": {
                    "priceRange": {
                        "min": float(min_price) if min_price is not None else 0,
                        "max": float(max_price) if max_price is not None else 2000,
                    },
                    "brands": brands,
                    "categories": ["Face Care", "Hair Care", "Body Care"],
                    "subcategories": subcategories,
                    "genders": genders,
                    "suitableTypes": suitable_types,
                    "concerns": concerns,
                },
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch product filter metadata: %s", exc)
        return jsonify({"success": False, "message": "Unable to load filter options."}), 500


@user_products_bp.get("")
@user_products_bp.get("/")
@login_required
def list_authenticated_products():
    """
    Retrieve authenticated products from MySQL with database-level filtering,
    normalized multi-value token matching, search, sorting, and pagination.
    """
    valid_cat, single_category = _resolve_category(request.args.get("category"))
    if not valid_cat:
        return jsonify({"success": False, "message": "Invalid product category."}), 400

    multi_categories = [
        resolved
        for raw in _get_multi_param("categories")
        if (resolved := CATEGORY_SLUG_MAP.get(raw.lower())) is not None
    ]

    brands = _get_multi_param("brand")
    subcategories = [
        norm for raw in _get_multi_param("subcategory") if (norm := normalize_subcategory(raw))
    ]
    suitable_types = _get_multi_param("suitableType")
    concerns = _get_multi_param("concern")
    gender_pref = request.args.get("gender")
    min_price = _parse_decimal(request.args.get("minPrice"))
    max_price = _parse_decimal(request.args.get("maxPrice"))
    search = (request.args.get("search") or "").strip()
    sort_key = (request.args.get("sort") or "default").strip().lower()
    if sort_key not in SORT_OPTIONS:
        sort_key = "default"

    page = _parse_int(request.args.get("page"), default=1, minimum=1, maximum=10000)
    limit = _parse_int(request.args.get("limit"), default=24, minimum=1, maximum=100)

    try:
        query = Product.query

        if single_category:
            query = query.filter(Product.category == single_category)
        elif multi_categories:
            query = query.filter(Product.category.in_(multi_categories))

        if brands:
            query = query.filter(Product.brand.in_(brands))

        if subcategories:
            query = query.filter(Product.subcategory.in_(subcategories))

        allowed_genders = normalize_gender_filter(gender_pref)
        if allowed_genders:
            query = query.filter(Product.gender.in_(allowed_genders))

        if min_price is not None:
            query = query.filter(Product.price >= min_price)
        if max_price is not None:
            query = query.filter(Product.price <= max_price)

        if search:
            pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Product.product_name.ilike(pattern),
                    Product.brand.ilike(pattern),
                    Product.category.ilike(pattern),
                    Product.subcategory.ilike(pattern),
                    Product.concern.ilike(pattern),
                    Product.suitable_type.ilike(pattern),
                )
            )

        query = query.order_by(SORT_OPTIONS[sort_key], Product.id.asc())

        if not suitable_types and not concerns:
            total = query.count()
            offset = (page - 1) * limit
            items = query.offset(offset).limit(limit).all()
        else:
            # Apply exact normalized comma-token matching for multi-value fields
            candidates = query.all()
            matched = [
                item
                for item in candidates
                if product_matches_suitable_types(item.suitable_type, suitable_types)
                and product_matches_concerns(item.concern, concerns)
            ]
            total = len(matched)
            offset = (page - 1) * limit
            items = matched[offset : offset + limit]

        return jsonify(
            {
                "success": True,
                "category": single_category or "All Products",
                "products": [item.to_authenticated_dict() for item in items],
                "pagination": {
                    "page": page,
                    "limit": limit,
                    "total": total,
                    "hasMore": offset + len(items) < total,
                },
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch authenticated products: %s", exc)
        return jsonify({"success": False, "message": "Unable to load products right now."}), 500


@user_products_bp.get("/matched")
@login_required
def get_profile_matched_products():
    """
    Retrieve products from MySQL matching the user's saved profile preferences
    using transparent database matching (no AI/ML claims).
    """
    limit = _parse_int(request.args.get("limit"), default=8, minimum=1, maximum=24)

    try:
        profile = UserProfile.query.filter_by(user_id=g.current_user.id).first()
        if not profile or not profile.profile_completed:
            return jsonify(
                {
                    "success": True,
                    "profileCompleted": False,
                    "products": [],
                    "totalMatched": 0,
                }
            ), 200

        selected_cats = profile.selected_category_list()
        if not selected_cats:
            selected_cats = ["Face Care", "Hair Care", "Body Care"]

        selected_brands = [
            b for b in (profile.preferred_brands or []) if b and b != "No Brand Preference"
        ]
        allowed_genders = normalize_gender_filter(profile.product_gender_preference)

        base_query = Product.query.filter(Product.category.in_(selected_cats))
        if profile.min_budget is not None:
            base_query = base_query.filter(Product.price >= profile.min_budget)
        if profile.max_budget is not None:
            base_query = base_query.filter(Product.price <= profile.max_budget)
        if allowed_genders:
            base_query = base_query.filter(Product.gender.in_(allowed_genders))
        if selected_brands:
            base_query = base_query.filter(Product.brand.in_(selected_brands))

        candidates = base_query.order_by(Product.id.asc()).all()

        # Fallback if brand/budget/gender combo is empty: relax brand constraint first
        if not candidates and selected_brands:
            relaxed_query = Product.query.filter(Product.category.in_(selected_cats))
            if profile.min_budget is not None:
                relaxed_query = relaxed_query.filter(Product.price >= profile.min_budget)
            if profile.max_budget is not None:
                relaxed_query = relaxed_query.filter(Product.price <= profile.max_budget)
            if allowed_genders:
                relaxed_query = relaxed_query.filter(Product.gender.in_(allowed_genders))
            candidates = relaxed_query.order_by(Product.id.asc()).all()

        hair_subcategories = [
            norm
            for s in (profile.preferred_hair_products or [])
            if (norm := normalize_subcategory(s))
        ]
        if "Serum" in hair_subcategories and "Hair Serum" not in hair_subcategories:
            hair_subcategories.append("Hair Serum")

        cat_preferences = {
            "Face Care": {
                "types": [profile.face_skin_type] if profile.face_skin_type else [],
                "concerns": profile.face_concerns or [],
                "subcategories": [
                    norm
                    for s in (profile.preferred_face_products or [])
                    if (norm := normalize_subcategory(s))
                ],
            },
            "Hair Care": {
                "types": [profile.scalp_type] if profile.scalp_type else [],
                "concerns": profile.hair_concerns or [],
                "subcategories": hair_subcategories,
            },
            "Body Care": {
                "types": [profile.body_skin_type] if profile.body_skin_type else [],
                "concerns": profile.body_concerns or [],
                "subcategories": [
                    norm
                    for s in (profile.preferred_body_products or [])
                    if (norm := normalize_subcategory(s))
                ],
            },
        }

        strict_matches = []
        type_or_concern_matches = []

        for item in candidates:
            pref = cat_preferences.get(item.category, {"types": [], "concerns": [], "subcategories": []})
            type_ok = product_matches_suitable_types(item.suitable_type, pref["types"])
            concern_ok = product_matches_concerns(item.concern, pref["concerns"])
            sub_ok = (not pref["subcategories"]) or (item.subcategory in pref["subcategories"])

            if type_ok and concern_ok and sub_ok:
                strict_matches.append(item)
            elif type_ok and concern_ok:
                type_or_concern_matches.append(item)

        final_matches = strict_matches or type_or_concern_matches or candidates
        return jsonify(
            {
                "success": True,
                "profileCompleted": True,
                "products": [item.to_authenticated_dict() for item in final_matches[:limit]],
                "totalMatched": len(final_matches),
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch profile-matched products: %s", exc)
        return jsonify({"success": False, "message": "Unable to load matched products."}), 500


@user_products_bp.get("/<string:product_id>")
@login_required
def get_authenticated_product_details(product_id: str):
    """Retrieve complete customer-facing details for a single product by Product ID."""
    clean_id = (product_id or "").strip()
    if not clean_id:
        return jsonify({"success": False, "message": "Product ID is required."}), 400

    try:
        product = Product.query.filter_by(product_id=clean_id).first()
        if product is None:
            return jsonify({"success": False, "message": "Product not found."}), 404

        return jsonify(
            {
                "success": True,
                "product": product.to_authenticated_dict(),
            }
        ), 200
    except SQLAlchemyError as exc:
        db.session.rollback()
        current_app.logger.error("Failed to fetch product details for %s: %s", clean_id, exc)
        return jsonify({"success": False, "message": "Unable to load product details."}), 500
