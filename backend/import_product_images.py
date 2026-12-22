"""
Incremental ZIP Product Image Integrator for GlowNest.

Extracts JPG product images from a provided ZIP archive (including nested folders),
matches image filenames against existing Product IDs in MySQL, saves matched images under
public/assets/products/images/<ProductID>.jpg, updates only matching products' image
columns, preserves all previously integrated product images and metadata, and prints a
verification summary.
"""

import argparse
import sys
import zipfile
from pathlib import Path, PurePosixPath

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from extensions import db  # noqa: E402
from models.product import Product  # noqa: E402

DEFAULT_IMAGES_DIR = REPO_ROOT / "public" / "assets" / "products" / "images"
PUBLIC_IMAGE_URL_PREFIX = "/assets/products/images"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg"}


def _is_ignored_zip_member(member_name: str) -> bool:
    """Ignore macOS metadata folders and hidden resource-fork entries inside ZIPs."""
    posix = PurePosixPath(member_name.replace("\\", "/"))
    parts = posix.parts
    if not parts:
        return True
    if any(part == "__MACOSX" for part in parts):
        return True
    return posix.name.startswith("._")


def import_product_images_from_zip(
    zip_path: Path,
    *,
    images_dir: Path = DEFAULT_IMAGES_DIR,
    url_prefix: str = PUBLIC_IMAGE_URL_PREFIX,
) -> dict:
    """
    Extract JPG images from `zip_path`, match by Product ID, and update matching Product rows.
    Preserves all existing product images and all other product columns.
    """
    if not zip_path.exists():
        raise FileNotFoundError(f"ZIP file not found: {zip_path}")

    summary = {
        "zip_entries": 0,
        "jpg_candidates": 0,
        "matched": 0,
        "updated": 0,
        "already_linked": 0,
        "unmatched_files": [],
        "duplicate_in_zip": [],
        "ignored_non_jpg": [],
        "empty_files": [],
    }

    candidate_members: dict[str, zipfile.ZipInfo] = {}
    duplicate_keys: set[str] = set()

    with zipfile.ZipFile(zip_path, "r") as archive:
        for info in archive.infolist():
            if info.is_dir() or _is_ignored_zip_member(info.filename):
                continue

            summary["zip_entries"] += 1
            basename = PurePosixPath(info.filename.replace("\\", "/")).name
            suffix = Path(basename).suffix.lower()
            if suffix not in ALLOWED_EXTENSIONS:
                summary["ignored_non_jpg"].append(info.filename)
                continue

            stem = Path(basename).stem.strip()
            if not stem:
                summary["ignored_non_jpg"].append(info.filename)
                continue

            key = stem.upper()
            if key in duplicate_keys:
                summary["duplicate_in_zip"].append(info.filename)
                continue
            if key in candidate_members:
                duplicate_keys.add(key)
                removed = candidate_members.pop(key)
                summary["duplicate_in_zip"].extend([removed.filename, info.filename])
                continue

            candidate_members[key] = info

        summary["jpg_candidates"] = len(candidate_members)

        all_products = Product.query.all()
        products_by_id = {p.product_id.strip().upper(): p for p in all_products if p.product_id}

        images_dir.mkdir(parents=True, exist_ok=True)
        normalized_prefix = "/" + url_prefix.strip("/")

        try:
            for key, info in sorted(candidate_members.items()):
                product = products_by_id.get(key)
                if product is None:
                    summary["unmatched_files"].append(info.filename)
                    continue

                data = archive.read(info)
                if not data:
                    summary["empty_files"].append(info.filename)
                    continue

                target_filename = f"{product.product_id}.jpg"
                target_path = images_dir / target_filename
                target_path.write_bytes(data)

                target_url = f"{normalized_prefix}/{target_filename}"
                summary["matched"] += 1
                if product.image != target_url:
                    product.image = target_url
                    summary["updated"] += 1
                else:
                    summary["already_linked"] += 1

            db.session.commit()
        except Exception:
            db.session.rollback()
            raise

    return summary


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Integrate product JPG images from a ZIP archive into GlowNest."
    )
    parser.add_argument(
        "zip_path",
        type=Path,
        help="Path to the ZIP archive containing <ProductID>.jpg images.",
    )
    parser.add_argument(
        "--images-dir",
        type=Path,
        default=DEFAULT_IMAGES_DIR,
        help="Destination folder under public/ for extracted JPG images.",
    )
    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        before_with_image = Product.query.filter(Product.image.isnot(None)).count()
        summary = import_product_images_from_zip(args.zip_path, images_dir=args.images_dir)
        after_with_image = Product.query.filter(Product.image.isnot(None)).count()
        total_products = Product.query.count()
        without_image = total_products - after_with_image

    print("\n=== GlowNest Product Image Integration Summary ===")
    print(f"ZIP File               : {args.zip_path.name}")
    print(f"Images Directory       : {args.images_dir}")
    print(f"ZIP File Entries       : {summary['zip_entries']}")
    print(f"Valid JPG Candidates   : {summary['jpg_candidates']}")
    print(f"Matched Products       : {summary['matched']}")
    print(f"DB Image Paths Updated : {summary['updated']}")
    print(f"Already Linked (Same)  : {summary['already_linked']}")
    print(f"Unmatched JPGs         : {len(summary['unmatched_files'])}")
    print(f"Duplicate IDs in ZIP   : {len(summary['duplicate_in_zip'])}")
    print(f"Ignored Non-JPGs       : {len(summary['ignored_non_jpg'])}")
    print(f"Empty Files            : {len(summary['empty_files'])}")
    print("\n=== Database Image Coverage ===")
    print(f"Before ZIP Integration : {before_with_image} / {total_products}")
    print(f"After ZIP Integration  : {after_with_image} / {total_products}")
    print(f"Still Using Placeholder: {without_image}")

    if summary["unmatched_files"]:
        print(f"Unmatched list (up to 10): {summary['unmatched_files'][:10]}")
    if summary["duplicate_in_zip"]:
        print(f"Duplicate list (up to 10): {summary['duplicate_in_zip'][:10]}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
