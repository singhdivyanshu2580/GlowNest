from flask import Blueprint, current_app, jsonify, request
from sqlalchemy.exc import OperationalError, ProgrammingError, SQLAlchemyError

from extensions import db
from models.product import Product

products_bp = Blueprint("products", __name__, url_prefix="/api/products")

CATEGORY_SLUG_MAP = {
    "face-care": ("Face Care", "face-care"),
    "face care": ("Face Care", "face-care"),
    "face": ("Face Care", "face-care"),
    "hair-care": ("Hair Care", "hair-care"),
    "hair care": ("Hair Care", "hair-care"),
    "hair": ("Hair Care", "hair-care"),
    "body-care": ("Body Care", "body-care"),
    "body care": ("Body Care", "body-care"),
    "body": ("Body Care", "body-care"),
}


def _resolve_category(raw_category: str | None) -> tuple[str, str] | None:
    if not raw_category:
        return None
    return CATEGORY_SLUG_MAP.get(raw_category.strip().lower())


def _parse_positive_int(raw_value: str | None, default: int, minimum: int = 1, maximum: int = 100) -> int:
    if raw_value is None:
        return default
    try:
        parsed = int(raw_value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(parsed, maximum))


@products_bp.get("")
@products_bp.get("/")
def list_products():
    """Return paginated public product catalogue items filtered by category."""
    raw_category = request.args.get("category")
    resolved = None
    if raw_category is not None and raw_category.strip() != "":
        resolved = _resolve_category(raw_category)
        if resolved is None:
            return jsonify(
                {
                    "success": False,
                    "message": "Invalid product category. Use face-care, hair-care, or body-care.",
                }
            ), 400

    page = _parse_positive_int(request.args.get("page"), default=1, minimum=1, maximum=10000)
    limit = _parse_positive_int(request.args.get("limit"), default=24, minimum=1, maximum=100)

    try:
        query = Product.query
        if resolved is not None:
            category_name, category_slug = resolved
            query = query.filter(Product.category == category_name)
        else:
            category_name, category_slug = "All Products", "all"

        total = query.count()
        offset = (page - 1) * limit
        items = query.order_by(Product.id.asc()).offset(offset).limit(limit).all()

        return jsonify(
            {
                "success": True,
                "category": category_name,
                "slug": category_slug,
                "products": [item.to_public_dict() for item in items],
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
        msg = str(exc).lower()
        if isinstance(exc, ProgrammingError) or "no such table" in msg or "doesn't exist" in msg:
            current_app.logger.error("Products table schema error: %s", exc)
            return jsonify(
                {
                    "success": False,
                    "message": "Product catalogue schema is not initialized. Please run database migrations.",
                }
            ), 500
        if isinstance(exc, OperationalError):
            current_app.logger.error("Database connection error while fetching products: %s", exc)
            return jsonify(
                {
                    "success": False,
                    "message": "Database service is currently unavailable. Please try again later.",
                }
            ), 503
        current_app.logger.exception("Unexpected error fetching products.")
        return jsonify(
            {
                "success": False,
                "message": "Unable to load products right now. Please try again.",
            }
        ), 500
