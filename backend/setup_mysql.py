"""
Interactive MySQL Setup Helper for GlowNest.

Securely prompts for the local MySQL root password (never echoed or logged),
creates `glownest_db` and a dedicated `glownest_user`, writes `backend/.env`
with a generated `SECRET_KEY`, and runs Alembic migrations (`flask db upgrade`).
"""

import getpass
import os
import secrets
import subprocess
import sys
from pathlib import Path

import pymysql

BACKEND_DIR = Path(__file__).resolve().parent
ENV_PATH = BACKEND_DIR / ".env"

DB_HOST = "localhost"
DB_PORT = 3306
DB_NAME = "glownest_db"
APP_DB_USER = "glownest_user"


def _write_env_file(app_db_password: str, secret_key: str) -> None:
    content = (
        "# GlowNest Backend Environment Configuration\n"
        "# Generated locally by setup_mysql.py — never commit this file.\n\n"
        "FLASK_ENV=development\n"
        "FLASK_APP=app:app\n"
        "FLASK_HOST=127.0.0.1\n"
        "FLASK_PORT=5000\n\n"
        f"SECRET_KEY={secret_key}\n\n"
        f"DB_HOST={DB_HOST}\n"
        f"DB_PORT={DB_PORT}\n"
        f"DB_NAME={DB_NAME}\n"
        f"DB_USER={APP_DB_USER}\n"
        f"DB_PASSWORD={app_db_password}\n\n"
        "SESSION_COOKIE_NAME=glownest_session\n"
        "SESSION_COOKIE_SAMESITE=Lax\n"
        "SESSION_COOKIE_SECURE=false\n"
        "SESSION_LIFETIME_SECONDS=86400\n\n"
        "CSRF_COOKIE_NAME=glownest_csrf\n"
        "CSRF_TOKEN_MAX_AGE=86400\n\n"
        "CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173\n\n"
        "RATELIMIT_ENABLED=true\n"
        "RATELIMIT_SIGNUP=5 per minute\n"
        "RATELIMIT_LOGIN=10 per minute\n"
    )
    ENV_PATH.write_text(content, encoding="utf-8")


def main() -> int:
    print("=== GlowNest MySQL & Backend Configuration ===")
    print(f"Target MySQL Server: {DB_HOST}:{DB_PORT}")
    print(f"Target Database:     {DB_NAME}")
    print(f"Application User:    {APP_DB_USER}\n")

    root_password = getpass.getpass("Enter your MySQL 'root' password (input is hidden): ")

    try:
        conn = pymysql.connect(
            host=DB_HOST,
            port=DB_PORT,
            user="root",
            password=root_password,
            charset="utf8mb4",
            autocommit=True,
        )
    except pymysql.MySQLError as exc:
        print(f"\n[ERROR] Could not connect to MySQL as 'root': {exc}")
        print("Verify that the MySQL80 service is running and the root password is correct.")
        return 1

    app_password = secrets.token_urlsafe(24)
    secret_key = secrets.token_hex(32)

    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
            for host in ("localhost", "127.0.0.1"):
                cur.execute(
                    f"CREATE USER IF NOT EXISTS %s@%s IDENTIFIED BY %s;",
                    (APP_DB_USER, host, app_password),
                )
                cur.execute(
                    f"ALTER USER %s@%s IDENTIFIED BY %s;",
                    (APP_DB_USER, host, app_password),
                )
                cur.execute(
                    f"GRANT ALL PRIVILEGES ON `{DB_NAME}`.* TO %s@%s;",
                    (APP_DB_USER, host),
                )
            cur.execute("FLUSH PRIVILEGES;")
        print(f"[OK] Database `{DB_NAME}` and user `{APP_DB_USER}` configured.")
    finally:
        conn.close()

    # Verify the dedicated application user can connect to glownest_db
    try:
        app_conn = pymysql.connect(
            host=DB_HOST,
            port=DB_PORT,
            user=APP_DB_USER,
            password=app_password,
            database=DB_NAME,
            charset="utf8mb4",
        )
        app_conn.close()
        print(f"[OK] Verified connection to `{DB_NAME}` as `{APP_DB_USER}`.")
    except pymysql.MySQLError as exc:
        print(f"\n[ERROR] Created user `{APP_DB_USER}`, but test connection failed: {exc}")
        return 1

    _write_env_file(app_password, secret_key)
    print(f"[OK] Wrote configuration to {ENV_PATH} (credentials are not printed).")

    # Run Alembic / Flask-Migrate database upgrade
    env = os.environ.copy()
    env["FLASK_APP"] = "app:app"
    print("\nRunning database migrations (`flask db upgrade`)...")
    result = subprocess.run(
        [sys.executable, "-m", "flask", "db", "upgrade"],
        cwd=str(BACKEND_DIR),
        env=env,
    )
    if result.returncode != 0:
        print("[ERROR] Database migration failed.")
        return result.returncode

    print("\n[SUCCESS] GlowNest MySQL database, backend .env, and schema migrations are ready!")
    print("Next: start the backend with:")
    print(f"  {sys.executable} {BACKEND_DIR / 'app.py'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
