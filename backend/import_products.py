"""
Reusable CSV Product Importer for GlowNest.

Reads GlowNest_Products(1).csv, validates columns and row values, normalizes category
names ("Face" -> "Face Care", "Lip Care" -> "Face Care", "Hair Care" -> "Hair Care",
"Body Care" -> "Body Care"), ignores external CSV Image URLs so local/manual images
remain protected, supports safe atomic dataset replacement, and prints an import summary.
"""

import argparse
import csv
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from extensions import db  # noqa: E402
from models.product import Product  # noqa: E402

DEFAULT_CSV_PATH = BACKEND_DIR / "data" / "GlowNest_Products(1).csv"

REQUIRED_COLUMNS = (
    "Product ID",
    "Product Name",
    "Brand",
    "Category",
    "Subcategory",
    "Price",
    "Gender",
    "Suitable Type",
    "Concern",
    "Image",
    "Product Link",
)

CATEGORY_MAP = {
    "face": "Face Care",
    "face care": "Face Care",
    "lip": "Face Care",
    "lip care": "Face Care",
    "hair": "Hair Care",
    "hair care": "Hair Care",
    "body": "Body Care",
    "body care": "Body Care",
}


def _clean_text(value: str | None) -> str:
    if value is None:
        return ""
    return " ".join(value.strip().split())


def normalize_category(raw_category: str | None) -> str | None:
    cleaned = _clean_text(raw_category).lower()
    return CATEGORY_MAP.get(cleaned)


def parse_price(raw_price: str | None) -> Decimal | None:
    cleaned = _clean_text(raw_price)
    if not cleaned:
        return None
    try:
        dec = Decimal(cleaned).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return None
    if dec < Decimal("0.00"):
        return None
    return dec


def _parse_and_validate_csv(csv_path: Path, *, ignore_image: bool = True) -> tuple[list[dict], dict]:
    """Validate CSV headers and rows before performing any database writes."""
    if not csv_path.exists():
        raise FileNotFoundError(f"CSV file not found: {csv_path}")

    records: list[dict] = []
    stats = {
        "total_rows": 0,
        "failed": 0,
        "duplicate_ids": 0,
    }
    seen_ids: set[str] = set()

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames:
            raise ValueError("CSV file is empty or missing a header row.")

        normalized_headers = {h.strip(): h for h in reader.fieldnames if h}
        missing_columns = [col for col in REQUIRED_COLUMNS if col not in normalized_headers]
        if missing_columns:
            raise ValueError(f"Missing required CSV columns: {', '.join(missing_columns)}")

        for line_number, raw_row in enumerate(reader, start=2):
            stats["total_rows"] += 1
            row = {col: raw_row.get(normalized_headers[col], "") for col in REQUIRED_COLUMNS}

            product_id = _clean_text(row["Product ID"])
            product_name = _clean_text(row["Product Name"])
            brand = _clean_text(row["Brand"])
            category = normalize_category(row["Category"])
            subcategory = _clean_text(row["Subcategory"])
            price = parse_price(row["Price"])
            gender = _clean_text(row["Gender"]) or "Unisex"
            suitable_type = _clean_text(row["Suitable Type"]) or None
            concern = _clean_text(row["Concern"]) or None
            csv_image = None if ignore_image else (_clean_text(row["Image"]) or None)
            product_link = _clean_text(row["Product Link"]) or None

            if not product_id or not product_name or not brand or not category or not subcategory or price is None:
                print(f"[FAIL] Line {line_number}: invalid required fields (Product ID={product_id!r})")
                stats["failed"] += 1
                continue

            if product_id in seen_ids:
                print(f"[SKIP] Line {line_number}: duplicate Product ID in CSV ({product_id})")
                stats["duplicate_ids"] += 1
                continue
            seen_ids.add(product_id)

            records.append(
                {
                    "product_id": product_id,
                    "product_name": product_name,
                    "brand": brand,
                    "category": category,
                    "subcategory": subcategory,
                    "price": price,
                    "gender": gender,
                    "suitable_type": suitable_type,
                    "concern": concern,
                    "image": csv_image,
                    "product_link": product_link,
                }
            )

    return records, stats


def replace_products_from_csv(csv_path: Path = DEFAULT_CSV_PATH, *, ignore_image: bool = True) -> dict:
    """Atomically replace all products in the database with validated rows from CSV."""
    records, stats = _parse_and_validate_csv(csv_path, ignore_image=ignore_image)
    if stats["failed"] > 0 or stats["duplicate_ids"] > 0 or not records:
        raise ValueError(
            "CSV validation failed before database replacement "
            f"(failed={stats['failed']}, duplicate_ids={stats['duplicate_ids']}, valid_rows={len(records)})."
        )

    previous_count = Product.query.count()
    try:
        db.session.query(Product).delete(synchronize_session=False)
        db.session.add_all([Product(**record) for record in records])
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise

    return {
        "previous_count": previous_count,
        "inserted": len(records),
        "updated": 0,
        "skipped": stats["duplicate_ids"],
        "failed": stats["failed"],
        "duplicate_ids": stats["duplicate_ids"],
        "total_rows": stats["total_rows"],
    }


def import_products_from_csv(
    csv_path: Path = DEFAULT_CSV_PATH,
    *,
    replace: bool = False,
    ignore_image: bool = True,
) -> dict:
    """Import products from CSV inside the active Flask application context."""
    if replace:
        res = replace_products_from_csv(csv_path, ignore_image=ignore_image)
        return {
            "inserted": res["inserted"],
            "updated": res["updated"],
            "skipped": res["skipped"],
            "failed": res["failed"],
            "total_rows": res["total_rows"],
        }

    records, stats = _parse_and_validate_csv(csv_path, ignore_image=ignore_image)
    summary = {
        "inserted": 0,
        "updated": 0,
        "skipped": stats["duplicate_ids"],
        "failed": stats["failed"],
        "total_rows": stats["total_rows"],
    }

    try:
        for record in records:
            existing = Product.query.filter_by(product_id=record["product_id"]).first()
            if existing is None:
                db.session.add(Product(**record))
                summary["inserted"] += 1
                continue

            # Preserve manually added or future ZIP-integrated DB image when ignoring CSV images
            effective_image = existing.image if ignore_image or record["image"] is None else record["image"]
            existing_price = Decimal(existing.price).quantize(Decimal("0.01"))

            has_changes = (
                existing.product_name != record["product_name"]
                or existing.brand != record["brand"]
                or existing.category != record["category"]
                or existing.subcategory != record["subcategory"]
                or existing_price != record["price"]
                or existing.gender != record["gender"]
                or existing.suitable_type != record["suitable_type"]
                or existing.concern != record["concern"]
                or existing.image != effective_image
                or existing.product_link != record["product_link"]
            )

            if not has_changes:
                summary["skipped"] += 1
                continue

            existing.product_name = record["product_name"]
            existing.brand = record["brand"]
            existing.category = record["category"]
            existing.subcategory = record["subcategory"]
            existing.price = record["price"]
            existing.gender = record["gender"]
            existing.suitable_type = record["suitable_type"]
            existing.concern = record["concern"]
            existing.image = effective_image
            existing.product_link = record["product_link"]
            summary["updated"] += 1

        db.session.commit()
    except Exception:
        db.session.rollback()
        raise

    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Import GlowNest products from CSV into MySQL.")
    parser.add_argument(
        "--csv",
        type=Path,
        default=DEFAULT_CSV_PATH,
        help="Path to the products CSV file (default: backend/data/GlowNest_Products(1).csv).",
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Safely replace all existing product rows inside a single transaction.",
    )
    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        previous_in_db = Product.query.count()
        if args.replace:
            summary = replace_products_from_csv(args.csv, ignore_image=True)
        else:
            summary = import_products_from_csv(args.csv, replace=False, ignore_image=True)

        category_counts = (
            db.session.query(Product.category, db.func.count(Product.id))
            .group_by(Product.category)
            .order_by(Product.category.asc())
            .all()
        )
        total_in_db = Product.query.count()
        unique_brands = db.session.query(db.func.count(db.func.distinct(Product.brand))).scalar()
        unique_subcategories = db.session.query(db.func.count(db.func.distinct(Product.subcategory))).scalar()

    print("\n=== GlowNest Product Import Summary ===")
    print(f"Previous DB Count  : {previous_in_db}")
    print(f"CSV Rows Processed : {summary['total_rows']}")
    print(f"Inserted           : {summary['inserted']}")
    print(f"Updated            : {summary['updated']}")
    print(f"Skipped            : {summary['skipped']}")
    print(f"Failed             : {summary['failed']}")
    print("\n=== Database Category Totals ===")
    for cat, count in category_counts:
        print(f"  {cat:<12}: {count}")
    print(f"  Total       : {total_in_db}")
    print(f"  Brands      : {unique_brands}")
    print(f"  Subcategories: {unique_subcategories}")
    return 0 if summary["failed"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
