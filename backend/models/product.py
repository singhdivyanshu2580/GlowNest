from urllib.parse import urlparse

from extensions import db
from models.user import utc_now


def is_valid_http_url(url: str | None) -> bool:
    """Validate that a product purchase URL is a safe http/https link."""
    if not url or not isinstance(url, str):
        return False
    parsed = urlparse(url.strip())
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


class Product(db.Model):
    """GlowNest personal care product stored in MySQL for catalogue and future recommendations."""

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    product_id = db.Column(db.String(50), unique=True, nullable=False, index=True)
    product_name = db.Column(db.String(255), nullable=False)
    brand = db.Column(db.String(150), nullable=False)
    category = db.Column(db.String(100), nullable=False, index=True)
    subcategory = db.Column(db.String(100), nullable=False, index=True)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    gender = db.Column(db.String(50), nullable=False)
    suitable_type = db.Column(db.String(255), nullable=True)
    concern = db.Column(db.String(255), nullable=True)
    image = db.Column(db.String(500), nullable=True)
    product_link = db.Column(db.String(500), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    def to_public_dict(self) -> dict:
        """
        Return ONLY the public catalogue attributes.
        Pricing, concerns, suitable types, gender, brand, and purchase links are omitted.
        """
        return {
            "productId": self.product_id,
            "productName": self.product_name,
            "category": self.category,
            "subcategory": self.subcategory,
            "image": self.image or None,
        }

    def to_authenticated_dict(self) -> dict:
        """Return full customer-facing product attributes for authenticated users."""
        valid_link = is_valid_http_url(self.product_link)
        return {
            "productId": self.product_id,
            "productName": self.product_name,
            "brand": self.brand,
            "category": self.category,
            "subcategory": self.subcategory,
            "price": float(self.price) if self.price is not None else None,
            "gender": self.gender,
            "suitableType": self.suitable_type or None,
            "concern": self.concern or None,
            "image": self.image or None,
            "productLink": self.product_link.strip() if valid_link else None,
            "hasValidProductLink": valid_link,
        }
