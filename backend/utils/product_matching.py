"""
Normalization and exact token matching utilities for GlowNest product filtering
and user profile preference matching.
"""

SUITABLE_TYPE_SYNONYMS = {
    "normal skin": "normal",
    "normal": "normal",
    "dry skin": "dry",
    "dry hair": "dry",
    "dry": "dry",
    "oily skin": "oily",
    "oily hair": "oily",
    "oily": "oily",
    "combination skin": "combination",
    "combination": "combination",
    "sensitive skin": "sensitive",
    "sensitive": "sensitive",
    "acne-prone": "acne-prone",
    "acne prone": "acne-prone",
    "dandruff-prone": "dandruff-prone",
    "dandruff prone": "dandruff-prone",
    "damaged": "damaged",
    "damaged hair": "damaged",
    "frizzy": "frizzy",
    "frizzy hair": "frizzy",
    "all types": "all types",
    "not sure": None,
}

CONCERN_SYNONYMS = {
    "acne": {"acne"},
    "acne and pimples": {"acne"},
    "body acne": {"acne"},
    "anti-ageing": {"anti-ageing"},
    "anti ageing": {"anti-ageing"},
    "fine lines": {"anti-ageing"},
    "wrinkles": {"anti-ageing"},
    "blackheads": {"blackheads"},
    "whiteheads": {"blackheads", "acne"},
    "dark circles": {"dark circles"},
    "dark spots": {"pigmentation"},
    "pigmentation": {"pigmentation"},
    "uneven skin tone": {"pigmentation", "dullness"},
    "dryness": {"dryness"},
    "dry hair": {"dryness"},
    "dehydration": {"dryness"},
    "rough skin": {"dryness", "rough texture"},
    "dead skin": {"dryness", "tan removal", "exfoliation"},
    "dullness": {"dullness"},
    "lack of shine": {"dullness"},
    "oil control": {"oil control"},
    "excess oil": {"oil control"},
    "oily hair": {"oil control"},
    "open pores": {"open pores"},
    "visible pores": {"open pores"},
    "sensitivity": {"sensitivity"},
    "redness": {"sensitivity"},
    "itchy scalp": {"sensitivity", "dandruff"},
    "sun protection": {"sun protection"},
    "tan removal": {"tan removal"},
    "sun tan": {"tan removal"},
    "makeup removal": {"makeup removal"},
    "dandruff": {"dandruff"},
    "frizz": {"frizz"},
    "frizzy hair": {"frizz"},
    "hair fall": {"hair fall"},
    "hair breakage": {"hair fall", "damage repair"},
    "damaged hair": {"damage repair"},
    "hair thinning": {"hair fall", "hair growth"},
    "hair growth": {"hair growth"},
    "lack of volume": {"lack of volume", "hair growth"},
    "odour": {"odour"},
    "body odour": {"odour"},
    "excess sweating": {"odour"},
    "styling": {"styling"},
    "no specific concern": set(),
    "other": set(),
}

SUBCATEGORY_SYNONYMS = {
    "face wash": "Face Wash",
    "cleanser": "Cleanser",
    "face serum": "Serum",
    "serum": "Serum",
    "hair serum": "Hair Serum",
    "moisturizer": "Moisturiser",
    "moisturiser": "Moisturiser",
    "sunscreen": "Sunscreen",
    "toner": "Toner",
    "face mask": "Face Mask",
    "face scrub": "Scrub",
    "scrub": "Scrub",
    "night cream": "Night Cream",
    "day cream": "Day Cream",
    "eye cream": "Eye Cream",
    "sheet mask": "Sheet Mask",
    "face pack": "Face Pack",
    "spot treatment": "Spot Treatment",
    "lip care": "Lip Care",
    "facial kit": "Facial Kit",
    "gel": "Gel",
    "bleach": "Bleach",
    "shampoo": "Shampoo",
    "conditioner": "Conditioner",
    "hair oil": "Hair Oil",
    "hair mask": "Hair Mask",
    "styling gel": "Styling Gel",
    "styling wax": "Styling Wax",
    "body wash": "Body Wash",
    "body lotion": "Body Lotion",
    "body cream": "Body Cream",
    "body scrub": "Body Scrub",
    "deodorant": "Deodorant",
}


def tokenize_csv_field(raw_value: str | None) -> set[str]:
    """Split comma-separated attribute values into normalized lowercase tokens."""
    if not raw_value or not isinstance(raw_value, str):
        return set()
    return {part.strip().lower() for part in raw_value.split(",") if part.strip()}


def normalize_suitable_type(raw_value: str | None) -> str | None:
    if not raw_value or not isinstance(raw_value, str):
        return None
    key = raw_value.strip().lower()
    if key in SUITABLE_TYPE_SYNONYMS:
        return SUITABLE_TYPE_SYNONYMS[key]
    return key or None


def normalize_concern(raw_value: str | None) -> set[str]:
    if not raw_value or not isinstance(raw_value, str):
        return set()
    key = raw_value.strip().lower()
    if key in CONCERN_SYNONYMS:
        return set(CONCERN_SYNONYMS[key])
    return {key} if key else set()


def normalize_subcategory(raw_value: str | None) -> str | None:
    if not raw_value or not isinstance(raw_value, str):
        return None
    key = raw_value.strip().lower()
    if key in SUBCATEGORY_SYNONYMS:
        return SUBCATEGORY_SYNONYMS[key]
    return raw_value.strip() or None


def normalize_gender_filter(raw_gender: str | None) -> list[str] | None:
    """
    Map UI/profile gender preference to acceptable Product.gender values.
    Unisex products remain included when selecting men or women unless explicitly unisex-only.
    """
    if not raw_gender or not isinstance(raw_gender, str):
        return None
    key = raw_gender.strip().lower()
    if key in {"all", "no preference", ""}:
        return None
    if key in {"male", "men", "products marketed for men"}:
        return ["Male", "Unisex"]
    if key in {"female", "women", "products marketed for women"}:
        return ["Female", "Unisex"]
    if key in {"unisex", "unisex products"}:
        return ["Unisex"]
    return None


def product_matches_suitable_types(product_suitable_type: str | None, selected_types: list[str]) -> bool:
    """Apply OR logic within suitable_types with exact normalized token matching."""
    normalized_targets = {
        norm for item in selected_types if (norm := normalize_suitable_type(item)) is not None
    }
    if not normalized_targets:
        return True
    tokens = tokenize_csv_field(product_suitable_type)
    if "all types" in tokens:
        return True
    return bool(tokens & normalized_targets)


def product_matches_concerns(product_concern: str | None, selected_concerns: list[str]) -> bool:
    """Apply OR logic within concerns with exact normalized token matching."""
    normalized_targets: set[str] = set()
    for item in selected_concerns:
        normalized_targets.update(normalize_concern(item))
    if not normalized_targets:
        return True
    tokens = tokenize_csv_field(product_concern)
    return bool(tokens & normalized_targets)
