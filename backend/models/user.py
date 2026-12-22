from datetime import datetime, timezone

from extensions import db


def utc_now() -> datetime:
    """Return naive UTC datetime compatible with MySQL DATETIME columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(db.Model):
    """Registered GlowNest user account."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now, onupdate=utc_now)
    is_active = db.Column(db.Boolean, nullable=False, default=True)

    sessions = db.relationship(
        "UserSession",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def to_safe_dict(self) -> dict:
        """Return non-sensitive user fields safe for API responses."""
        return {
            "id": self.id,
            "email": self.email,
            "createdAt": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() + "Z" if self.updated_at else None,
            "isActive": self.is_active,
        }


class UserSession(db.Model):
    """Server-side authenticated session tracked via HTTP-only cookie token hash."""

    __tablename__ = "user_sessions"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    session_token_hash = db.Column(db.String(64), unique=True, nullable=False, index=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    expires_at = db.Column(db.DateTime, nullable=False, index=True)
    revoked_at = db.Column(db.DateTime, nullable=True)

    user = db.relationship("User", back_populates="sessions")

    @property
    def is_valid(self) -> bool:
        """Return True only when session has not been revoked and has not expired."""
        if self.revoked_at is not None:
            return False
        return self.expires_at > utc_now()
