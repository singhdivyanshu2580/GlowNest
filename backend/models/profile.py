from extensions import db
from models.user import utc_now


class UserProfile(db.Model):
    """Stores authenticated user personal care preferences and completion state."""

    __tablename__ = "user_profiles"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    full_name = db.Column(db.String(150), nullable=True)
    age = db.Column(db.Integer, nullable=True)
    gender = db.Column(db.String(50), nullable=True)

    preferred_categories = db.Column(db.JSON, nullable=True)

    face_skin_type = db.Column(db.String(50), nullable=True)
    face_concerns = db.Column(db.JSON, nullable=True)
    preferred_face_products = db.Column(db.JSON, nullable=True)

    hair_type = db.Column(db.String(50), nullable=True)
    scalp_type = db.Column(db.String(50), nullable=True)
    hair_concerns = db.Column(db.JSON, nullable=True)
    preferred_hair_products = db.Column(db.JSON, nullable=True)

    body_skin_type = db.Column(db.String(50), nullable=True)
    body_concerns = db.Column(db.JSON, nullable=True)
    preferred_body_products = db.Column(db.JSON, nullable=True)

    min_budget = db.Column(db.Numeric(10, 2), nullable=True)
    max_budget = db.Column(db.Numeric(10, 2), nullable=True)
    preferred_brands = db.Column(db.JSON, nullable=True)
    product_gender_preference = db.Column(db.String(50), nullable=True)

    allergies = db.Column(db.Text, nullable=True)
    avoid_ingredients = db.Column(db.Text, nullable=True)
    additional_preferences = db.Column(db.JSON, nullable=True)
    additional_requirements = db.Column(db.Text, nullable=True)

    profile_completed = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    user = db.relationship("User", backref=db.backref("profile", uselist=False, cascade="all, delete-orphan"))

    def selected_category_list(self) -> list[str]:
        cats = self.preferred_categories or []
        if "All Categories" in cats:
            return ["Face Care", "Hair Care", "Body Care"]
        return [c for c in cats if c in {"Face Care", "Hair Care", "Body Care"}]

    def calculate_completion(self) -> dict:
        """
        Calculate dynamic profile completion percentage based only on applicable
        questions for the user's selected categories.
        """
        applicable = []

        # Base questions (Step 1 & Step 2 & Step 6)
        applicable.append(bool(self.full_name and self.full_name.strip()))
        applicable.append(self.age is not None)
        applicable.append(bool(self.gender and self.gender.strip()))
        applicable.append(bool(self.preferred_categories and len(self.preferred_categories) > 0))

        selected_cats = self.selected_category_list()

        if "Face Care" in selected_cats:
            applicable.append(bool(self.face_skin_type and self.face_skin_type.strip()))
            applicable.append(bool(self.face_concerns and len(self.face_concerns) > 0))
            applicable.append(bool(self.preferred_face_products and len(self.preferred_face_products) > 0))

        if "Hair Care" in selected_cats:
            applicable.append(bool(self.hair_type and self.hair_type.strip()))
            applicable.append(bool(self.scalp_type and self.scalp_type.strip()))
            applicable.append(bool(self.hair_concerns and len(self.hair_concerns) > 0))
            applicable.append(bool(self.preferred_hair_products and len(self.preferred_hair_products) > 0))

        if "Body Care" in selected_cats:
            applicable.append(bool(self.body_skin_type and self.body_skin_type.strip()))
            applicable.append(bool(self.body_concerns and len(self.body_concerns) > 0))
            applicable.append(bool(self.preferred_body_products and len(self.preferred_body_products) > 0))

        prefs = self.additional_preferences if isinstance(self.additional_preferences, dict) else {}
        has_budget = (
            self.min_budget is not None
            or self.max_budget is not None
            or prefs.get("budgetPreset") == "no_restriction"
        )
        applicable.append(has_budget)
        applicable.append(bool(self.preferred_brands and len(self.preferred_brands) > 0))
        applicable.append(bool(self.product_gender_preference and self.product_gender_preference.strip()))

        total_applicable = len(applicable)
        answered_count = sum(1 for item in applicable if item)
        percentage = round((answered_count / total_applicable) * 100) if total_applicable > 0 else 0

        return {
            "completionPercentage": percentage,
            "answeredCount": answered_count,
            "totalApplicable": total_applicable,
            "profileCompleted": bool(self.profile_completed),
        }

    def to_dict(self) -> dict:
        completion = self.calculate_completion()
        prefs = self.additional_preferences if isinstance(self.additional_preferences, dict) else {}
        return {
            "id": self.id,
            "userId": self.user_id,
            "fullName": self.full_name or "",
            "age": self.age,
            "gender": self.gender or "",
            "preferredCategories": self.preferred_categories or [],
            "faceSkinType": self.face_skin_type or "",
            "faceConcerns": self.face_concerns or [],
            "preferredFaceProducts": self.preferred_face_products or [],
            "hairType": self.hair_type or "",
            "scalpType": self.scalp_type or "",
            "hairConcerns": self.hair_concerns or [],
            "preferredHairProducts": self.preferred_hair_products or [],
            "bodySkinType": self.body_skin_type or "",
            "bodyConcerns": self.body_concerns or [],
            "preferredBodyProducts": self.preferred_body_products or [],
            "minBudget": float(self.min_budget) if self.min_budget is not None else None,
            "maxBudget": float(self.max_budget) if self.max_budget is not None else None,
            "budgetPreset": prefs.get("budgetPreset", ""),
            "preferredBrands": self.preferred_brands or [],
            "productGenderPreference": self.product_gender_preference or "",
            "allergies": self.allergies or "",
            "avoidIngredients": self.avoid_ingredients or "",
            "additionalPreferences": {
                "sensitiveHistory": bool(prefs.get("sensitiveHistory", False)),
                "fragranceFree": bool(prefs.get("fragranceFree", False)),
                "sulphateFree": bool(prefs.get("sulphateFree", False)),
                "parabenFree": bool(prefs.get("parabenFree", False)),
                "vegan": bool(prefs.get("vegan", False)),
                "crueltyFree": bool(prefs.get("crueltyFree", False)),
            },
            "additionalRequirements": self.additional_requirements or "",
            "profileCompleted": bool(self.profile_completed),
            "completionPercentage": completion["completionPercentage"],
            "answeredCount": completion["answeredCount"],
            "totalApplicable": completion["totalApplicable"],
            "createdAt": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() + "Z" if self.updated_at else None,
        }
