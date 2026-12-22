from extensions import db
from models.product import Product


def _signup_and_login(client, csrf_headers, email: str, password: str = "ValidPass123!"):
    res_up = client.post(
        "/api/auth/signup",
        json={"email": email, "password": password, "confirmPassword": password},
        headers=csrf_headers(),
    )
    assert res_up.status_code == 201
    res_in = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
        headers=csrf_headers(),
    )
    assert res_in.status_code == 200
    return res_in.get_json()["csrfToken"]


def _seed_sample_products(app):
    with app.app_context():
        items = [
            Product(
                product_id="GN_T1",
                product_name="Alpha Vitamin C Serum",
                brand="Minimalist",
                category="Face Care",
                subcategory="Serum",
                price=599,
                gender="Unisex",
                suitable_type="Oily, Combination",
                concern="Dullness, Pigmentation",
                image=None,
                product_link="https://www.nykaa.com/search/result/?q=serum",
            ),
            Product(
                product_id="GN_T2",
                product_name="Tea Tree Acne Wash",
                brand="Plum",
                category="Face Care",
                subcategory="Face Wash",
                price=349,
                gender="Unisex",
                suitable_type="Oily, Acne-prone",
                concern="Acne, Oil control",
                image=None,
                product_link="https://www.nykaa.com/search/result/?q=wash",
            ),
            Product(
                product_id="GN_T3",
                product_name="Men Charcoal Wash",
                brand="Beardo",
                category="Face Care",
                subcategory="Face Wash",
                price=299,
                gender="Male",
                suitable_type="Oily, Normal",
                concern="Oil control",
                image=None,
                product_link="javascript:alert(1)",
            ),
            Product(
                product_id="GN_T4",
                product_name="Onion Anti-Hairfall Oil",
                brand="Mamaearth",
                category="Hair Care",
                subcategory="Hair Oil",
                price=399,
                gender="Unisex",
                suitable_type="Normal, Dry",
                concern="Hair fall",
                image=None,
                product_link="https://www.nykaa.com/search/result/?q=oil",
            ),
            Product(
                product_id="GN_T5",
                product_name="Shea Moisture Body Lotion",
                brand="Plum",
                category="Body Care",
                subcategory="Body Lotion",
                price=449,
                gender="Female",
                suitable_type="Dry, Normal",
                concern="Dryness",
                image=None,
                product_link="",
            ),
        ]
        db.session.add_all(items)
        db.session.commit()


def test_authenticated_endpoints_require_login(client):
    assert client.get("/api/profile").status_code == 401
    assert client.get("/api/profile/completion").status_code == 401
    assert client.get("/api/user/products").status_code == 401
    assert client.get("/api/user/products/filters").status_code == 401
    assert client.get("/api/user/products/categories").status_code == 401
    assert client.get("/api/user/products/matched").status_code == 401
    assert client.get("/api/user/products/GN_T1").status_code == 401


def test_user_profile_dynamic_completion_and_isolation(app, client, csrf_headers):
    _seed_sample_products(app)
    csrf_a = _signup_and_login(client, csrf_headers, "user_a@example.com")

    # Initial profile is empty & 0%
    res_init = client.get("/api/profile")
    assert res_init.status_code == 200
    assert res_init.get_json()["profile"]["completionPercentage"] == 0

    # Save partial draft (only Face Care selected + basic info)
    res_draft = client.put(
        "/api/profile",
        json={
            "fullName": "Aarav Sharma",
            "age": 24,
            "gender": "Male",
            "preferredCategories": ["Face Care"],
            "email": "hacked@example.com",  # must be ignored
            "markCompleted": False,
        },
        headers={"X-CSRF-Token": csrf_a},
    )
    assert res_draft.status_code == 200
    draft_data = res_draft.get_json()["profile"]
    assert draft_data["fullName"] == "Aarav Sharma"
    assert draft_data["completionPercentage"] == 40  # 4 of 10 applicable fields
    assert draft_data["profileCompleted"] is False

    # Confirm account email was NOT modified
    assert client.get("/api/profile").get_json()["email"] == "user_a@example.com"

    # Complete Face Care + Budget + Brands + Gender pref
    res_full = client.post(
        "/api/profile",
        json={
            "fullName": "Aarav Sharma",
            "age": 24,
            "gender": "Male",
            "preferredCategories": ["Face Care"],
            "faceSkinType": "Oily skin",
            "faceConcerns": ["Acne and pimples", "Excess oil"],
            "preferredFaceProducts": ["Face wash", "Face serum"],
            "minBudget": 200,
            "maxBudget": 600,
            "preferredBrands": ["Plum", "Minimalist"],
            "productGenderPreference": "Products marketed for men",
            "markCompleted": True,
        },
        headers={"X-CSRF-Token": csrf_a},
    )
    assert res_full.status_code == 200
    full_profile = res_full.get_json()["profile"]
    assert full_profile["completionPercentage"] == 100
    assert full_profile["profileCompleted"] is True

    # Matched products endpoint returns Face Care products matching user A
    res_matched = client.get("/api/user/products/matched")
    assert res_matched.status_code == 200
    matched_data = res_matched.get_json()
    assert matched_data["profileCompleted"] is True
    matched_ids = {p["productId"] for p in matched_data["products"]}
    assert "GN_T2" in matched_ids

    # User B has an isolated profile
    _signup_and_login(client, csrf_headers, "user_b@example.com")
    res_b = client.get("/api/profile")
    assert res_b.status_code == 200
    assert res_b.get_json()["email"] == "user_b@example.com"
    assert res_b.get_json()["profile"]["fullName"] == ""
    assert res_b.get_json()["profile"]["completionPercentage"] == 0


def test_user_products_filtering_sorting_search_and_details(app, client, csrf_headers):
    _seed_sample_products(app)
    _signup_and_login(client, csrf_headers, "shopper@example.com")

    # Category counts
    cats_res = client.get("/api/user/products/categories")
    assert cats_res.status_code == 200
    cats = {c["slug"]: c["count"] for c in cats_res.get_json()["categories"]}
    assert cats == {"all": 5, "face-care": 3, "hair-care": 1, "body-care": 1}

    # Dynamic filter metadata
    filters_res = client.get("/api/user/products/filters?category=face-care")
    assert filters_res.status_code == 200
    f = filters_res.get_json()["filters"]
    assert f["priceRange"] == {"min": 299.0, "max": 599.0}
    assert "Minimalist" in f["brands"]
    assert "Plum" in f["brands"]

    # Multi-brand OR + price AND + suitableType AND
    res_combo = client.get(
        "/api/user/products?category=face-care&brand=Minimalist&brand=Plum&maxPrice=400&suitableType=Oily"
    )
    assert res_combo.status_code == 200
    combo_ids = [p["productId"] for p in res_combo.get_json()["products"]]
    assert combo_ids == ["GN_T2"]

    # Gender Male includes Unisex + Male, excludes Female
    res_male = client.get("/api/user/products?gender=male")
    male_ids = {p["productId"] for p in res_male.get_json()["products"]}
    assert "GN_T3" in male_ids
    assert "GN_T1" in male_ids
    assert "GN_T5" not in male_ids

    # Search + Sort price_desc
    res_sort = client.get("/api/user/products?search=serum&sort=price_desc")
    assert res_sort.status_code == 200
    assert [p["productId"] for p in res_sort.get_json()["products"]] == ["GN_T1"]

    # Product details: valid https link vs unsafe/missing link
    d1 = client.get("/api/user/products/GN_T1")
    assert d1.status_code == 200
    assert d1.get_json()["product"]["hasValidProductLink"] is True
    assert d1.get_json()["product"]["productLink"].startswith("https://")

    d3 = client.get("/api/user/products/GN_T3")
    assert d3.status_code == 200
    assert d3.get_json()["product"]["hasValidProductLink"] is False
    assert d3.get_json()["product"]["productLink"] is None

    d5 = client.get("/api/user/products/GN_T5")
    assert d5.status_code == 200
    assert d5.get_json()["product"]["hasValidProductLink"] is False
