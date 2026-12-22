import logging
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, ProgrammingError, SQLAlchemyError
from werkzeug.exceptions import HTTPException

# Ensure backend directory is importable regardless of working directory
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

load_dotenv(BACKEND_DIR / ".env")

from config import CONFIG_MAP  # noqa: E402
from extensions import cors, db, limiter, migrate  # noqa: E402
from models import Product, User, UserProfile, UserSession  # noqa: F401, E402
from routes.auth import auth_bp, login_required  # noqa: E402
from routes.products import products_bp  # noqa: E402
from routes.profile import profile_bp  # noqa: E402
from routes.user_products import user_products_bp  # noqa: E402


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure the GlowNest Flask application."""
    env_name = config_name or os.environ.get("FLASK_ENV", "development").lower()
    config_cls = CONFIG_MAP.get(env_name, CONFIG_MAP["development"])

    app = Flask(__name__)
    app.config.from_object(config_cls)

    if not app.logger.handlers:
        logging.basicConfig(
            level=logging.INFO,
            format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        )

    if env_name == "production" and not app.config.get("SECRET_KEY"):
        raise RuntimeError("SECRET_KEY environment variable must be set in production.")

    db.init_app(app)
    migrate.init_app(app, db, directory=str(BACKEND_DIR / "migrations"))
    limiter.init_app(app)
    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": app.config["CORS_ORIGINS"],
                "supports_credentials": True,
                "allow_headers": ["Content-Type", "X-CSRF-Token"],
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            }
        },
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(user_products_bp)

    @app.get("/api/health")
    def health_check():
        return jsonify({"success": True, "status": "ok"}), 200

    @app.get("/api/health/db")
    def database_health_check():
        """Verify database connectivity and required users table presence."""
        try:
            db.session.execute(text("SELECT 1"))
            db.session.execute(text("SELECT 1 FROM users LIMIT 1"))
            return jsonify({"success": True, "status": "ok", "database": "ready"}), 200
        except (OperationalError, ProgrammingError) as exc:
            db.session.rollback()
            msg = str(exc).lower()
            if isinstance(exc, ProgrammingError) or "no such table" in msg or "doesn't exist" in msg:
                app.logger.error("Database health check schema error: %s", exc)
                return jsonify(
                    {
                        "success": False,
                        "status": "degraded",
                        "database": "unmigrated",
                        "message": "Database schema is not initialized. Please run database migrations.",
                    }
                ), 500
            app.logger.error("Database health check connection error: %s", exc)
            return jsonify(
                {
                    "success": False,
                    "status": "degraded",
                    "database": "unavailable",
                    "message": "Database service is currently unavailable. Please verify MySQL is running.",
                }
            ), 503

    @app.get("/api/dashboard")
    @login_required
    def protected_dashboard():
        """Minimal protected endpoint verifying authenticated backend access."""
        from flask import g

        return jsonify(
            {
                "success": True,
                "message": "Welcome to your GlowNest dashboard.",
                "user": g.current_user.to_safe_dict(),
            }
        ), 200

    @app.errorhandler(429)
    def handle_rate_limit(_error):
        return jsonify(
            {
                "success": False,
                "message": "Too many requests. Please wait a moment and try again.",
            }
        ), 429

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"success": False, "message": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_error):
        return jsonify({"success": False, "message": "Method not allowed."}), 405

    @app.errorhandler(SQLAlchemyError)
    def handle_sqlalchemy_error(error):
        db.session.rollback()
        if isinstance(error, OperationalError):
            app.logger.error("Unhandled database connection failure: %s", error)
            return jsonify(
                {
                    "success": False,
                    "message": "Database service is currently unavailable. Please verify MySQL is running and try again.",
                }
            ), 503
        app.logger.exception("Unhandled SQLAlchemy error.")
        return jsonify(
            {
                "success": False,
                "message": "An unexpected server error occurred. Please try again.",
            }
        ), 500

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        if isinstance(error, HTTPException):
            return jsonify({"success": False, "message": error.description}), error.code
        db.session.rollback()
        app.logger.exception("Unhandled server exception.")
        return jsonify(
            {
                "success": False,
                "message": "An unexpected server error occurred. Please try again.",
            }
        ), 500

    return app


app = create_app()

if __name__ == "__main__":
    host = os.environ.get("FLASK_HOST", "127.0.0.1")
    port = int(os.environ.get("FLASK_PORT", "5000"))
    debug = os.environ.get("FLASK_ENV", "development").lower() == "development"
    app.run(host=host, port=port, debug=debug)
