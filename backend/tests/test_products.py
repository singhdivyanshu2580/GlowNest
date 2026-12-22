from pathlib import Path
import zipfile
import pytest

from extensions import db
from import_product_images import import_product_images_from_zip
from import_products import import_products_from_csv
from models.product import Product


def test_import_products_idempotent_and_preserves_manual_images(app, tmp_path: Path):
    csv_file = tmp_path / "sample_products.csv"
    csv_file.write_text(
        "\n".join(
            [
                "Product ID,Product Name,Brand,Category,Subcategory,Price,Gender,Suitable Type,Concern,Image,Product Link",
                'GN901,Vitamin C Serum,Minimalist,Face,Serum,599,Unisex,"Oily, Normal",Dullness,,https://example.com/1',
                'GN902,Onion Shampoo,Mamaearth,Hair Care,Shampoo,349,Unisex,"Normal, Dry",Hair fall,,https://example.com/2',
                'GN903,Shea Body Lotion,Plum,Body Care,Body Lotion,449,Unisex,"Dry, Normal",Dryness,,https://example.com/3',
            ]
        ),
        encoding="utf-8",
    )

    with app.app_context():
        first = import_products_from_csv(csv_file)
        assert first == {"inserted": 3, "updated": 0, "skipped": 0, "failed": 0, "total_rows": 3}

        # Manually set an image on GN901
        product = Product.query.filter_by(product_id="GN901").first()
        assert product.category == "Face Care"
        product.image = "/assets/products/custom/gn901.jpg"
        db.session.commit()

        # Re-import same CSV with empty Image column -> should NOT overwrite manual image and should NOT duplicate
        second = import_products_from_csv(csv_file)
        assert second == {"inserted": 0, "updated": 0, "skipped": 3, "failed": 0, "total_rows": 3}
        assert Product.query.count() == 3
        refreshed = Product.query.filter_by(product_id="GN901").first()
        assert refreshed.image == "/assets/products/custom/gn901.jpg"


def test_replace_products_normalizes_lip_care_and_ignores_csv_images(app, tmp_path: Path):
    old_csv = tmp_path / "old_products.csv"
    old_csv.write_text(
        "\n".join(
            [
                "Product ID,Product Name,Brand,Category,Subcategory,Price,Gender,Suitable Type,Concern,Image,Product Link",
                'OLD001,Old Cream,BrandA,Face,Moisturiser,299,Unisex,All types,Dryness,https://old.example/img.jpg,https://example.com/old',
            ]
        ),
        encoding="utf-8",
    )

    new_csv = tmp_path / "new_products.csv"
    new_csv.write_text(
        "\n".join(
            [
                "Product ID,Product Name,Brand,Category,Subcategory,Price,Gender,Suitable Type,Concern,Image,Product Link",
                'GN0001,Rose Lip Balm,Plum,Lip Care,Lip Balm,199,Unisex,Dry,Dryness,https://external.example/lip.jpg,https://example.com/lip',
                'GN0002,Silk Hair Serum,Minimalist,Hair Care,Hair Serum,499,Unisex,Frizzy,Lack of volume,https://external.example/hair.jpg,https://example.com/hair',
            ]
        ),
        encoding="utf-8",
    )

    bad_csv = tmp_path / "bad_products.csv"
    bad_csv.write_text(
        "\n".join(
            [
                "Product ID,Product Name,Brand,Category,Subcategory,Price,Gender,Suitable Type,Concern,Image,Product Link",
                'GN0001,Dup 1,Plum,Face,Serum,199,Unisex,Dry,Dryness,,https://example.com/1',
                'GN0001,Dup 2,Plum,Face,Serum,199,Unisex,Dry,Dryness,,https://example.com/2',
            ]
        ),
        encoding="utf-8",
    )

    with app.app_context():
        import_products_from_csv(old_csv)
        assert Product.query.count() == 1

        # Invalid replacement CSV must abort without deleting existing rows
        with pytest.raises(ValueError):
            import_products_from_csv(bad_csv, replace=True)
        assert Product.query.filter_by(product_id="OLD001").first() is not None

        # Valid replacement removes old products, normalizes Lip Care -> Face Care, ignores external image URLs
        summary = import_products_from_csv(new_csv, replace=True)
        assert summary == {"inserted": 2, "updated": 0, "skipped": 0, "failed": 0, "total_rows": 2}
        assert Product.query.filter_by(product_id="OLD001").first() is None
        lip = Product.query.filter_by(product_id="GN0001").first()
        assert lip is not None
        assert lip.category == "Face Care"
        assert lip.subcategory == "Lip Balm"
        assert lip.image is None


def test_public_products_api_filters_paginates_and_hides_private_fields(app, client):
    with app.app_context():
        for idx in range(1, 28):
            db.session.add(
                Product(
                    product_id=f"GN_FACE_{idx}",
                    product_name=f"Face Product {idx}",
                    brand="GlowBrand",
                    category="Face Care",
                    subcategory="Serum",
                    price=499,
                    gender="Unisex",
                    suitable_type="Oily, Normal",
                    concern="Dullness",
                    image=None,
                    product_link="https://example.com/buy",
                )
            )
        db.session.add(
            Product(
                product_id="GN_HAIR_1",
                product_name="Hair Oil 1",
                brand="GlowBrand",
                category="Hair Care",
                subcategory="Hair Oil",
                price=399,
                gender="Unisex",
                suitable_type="Dry",
                concern="Hair fall",
                image=None,
                product_link="https://example.com/hair",
            )
        )
        db.session.commit()

    # Page 1 of face-care (limit 24)
    res1 = client.get("/api/products?category=face-care&page=1&limit=24")
    assert res1.status_code == 200
    body1 = res1.get_json()
    assert body1["success"] is True
    assert body1["category"] == "Face Care"
    assert len(body1["products"]) == 24
    assert body1["pagination"] == {"page": 1, "limit": 24, "total": 27, "hasMore": True}

    # Ensure private fields are NOT exposed in public API
    sample = body1["products"][0]
    assert set(sample.keys()) == {"productId", "productName", "category", "subcategory", "image"}

    # Page 2 of face-care
    res2 = client.get("/api/products?category=face-care&page=2&limit=24")
    assert res2.status_code == 200
    body2 = res2.get_json()
    assert len(body2["products"]) == 3
    assert body2["pagination"]["hasMore"] is False

    # Hair care isolation
    res_hair = client.get("/api/products?category=hair-care")
    assert res_hair.status_code == 200
    assert res_hair.get_json()["pagination"]["total"] == 1

    # Invalid category rejected
    res_bad = client.get("/api/products?category=unknown-category")
    assert res_bad.status_code == 400


def test_incremental_zip_image_integration(app, tmp_path: Path):
    with app.app_context():
        db.session.add_all(
            [
                Product(
                    product_id="GN0001",
                    product_name="Product One",
                    brand="Beardo",
                    category="Face Care",
                    subcategory="Face Cream",
                    price=99,
                    gender="Male",
                    suitable_type="All types",
                    concern="Dullness",
                    image=None,
                    product_link="https://example.com/1",
                ),
                Product(
                    product_id="GN0002",
                    product_name="Product Two",
                    brand="Beardo",
                    category="Face Care",
                    subcategory="Face Wash",
                    price=199,
                    gender="Male",
                    suitable_type="Oily",
                    concern="Acne",
                    image=None,
                    product_link="https://example.com/2",
                ),
                Product(
                    product_id="GN0003",
                    product_name="Product Three",
                    brand="Plum",
                    category="Body Care",
                    subcategory="Soap",
                    price=149,
                    gender="Unisex",
                    suitable_type="Dry",
                    concern="Dryness",
                    image=None,
                    product_link="https://example.com/3",
                ),
            ]
        )
        db.session.commit()

        images_dir = tmp_path / "public_images"
        zip1 = tmp_path / "part1.zip"
        with zipfile.ZipFile(zip1, "w") as zf:
            zf.writestr("nested/GN0001.jpg", b"jpg-bytes-1")
            zf.writestr("__MACOSX/._GN0001.jpg", b"junk")
            zf.writestr("UNKNOWN99.jpg", b"unmatched")
            zf.writestr("readme.txt", b"ignored")

        summary1 = import_product_images_from_zip(zip1, images_dir=images_dir)
        assert summary1["matched"] == 1
        assert summary1["updated"] == 1
        assert summary1["unmatched_files"] == ["UNKNOWN99.jpg"]
        assert summary1["ignored_non_jpg"] == ["readme.txt"]
        assert (images_dir / "GN0001.jpg").read_bytes() == b"jpg-bytes-1"

        zip2 = tmp_path / "part2.zip"
        with zipfile.ZipFile(zip2, "w") as zf:
            zf.writestr("gn0002.jpg", b"jpg-bytes-2")

        summary2 = import_product_images_from_zip(zip2, images_dir=images_dir)
        assert summary2["matched"] == 1
        assert summary2["updated"] == 1
        assert (images_dir / "GN0002.jpg").read_bytes() == b"jpg-bytes-2"

        p1 = Product.query.filter_by(product_id="GN0001").first()
        p2 = Product.query.filter_by(product_id="GN0002").first()
        p3 = Product.query.filter_by(product_id="GN0003").first()
        assert p1.image == "/assets/products/images/GN0001.jpg"
        assert p1.product_name == "Product One"
        assert p2.image == "/assets/products/images/GN0002.jpg"
        assert p3.image is None
