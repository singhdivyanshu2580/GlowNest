# GlowNest — Personalized Skin, Hair & Body Care

GlowNest is a web application for personalized skin, hair, and body care product recommendations, built with **React + Vite** on the frontend and **Python Flask + SQLAlchemy + MySQL** on the backend.

## Features Implemented

- **Landing Page**: Preserved hero, About slider, Brands carousel, Products categories, and Clothing preview.
- **Email & Password Authentication**:
  - Dedicated Sign Up (`/signup`) and Login (`/login`) pages with responsive 50/50 split layout and custom personal care illustration.
  - Client-side and server-side validation, email normalization, show/hide password toggles, and password strength indicator.
  - Argon2id password hashing (`argon2-cffi`) supporting long passwords and passphrases without silent truncation.
  - Server-side sessions stored in MySQL (`user_sessions`) and delivered via `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production).
  - Double-submit signed CSRF protection (`X-CSRF-Token` + `glownest_csrf` cookie) and rate limiting (`Flask-Limiter`) on signup and login.
  - Session ID regeneration on login and immediate server-side session invalidation on logout.
  - Protected `/dashboard` route and dynamic Header account controls.

---

## Project Structure

```text
GlowNest/
├── public/assets/auth/
│   └── personal-care-illustration.jpg
├── src/
│   ├── components/
│   │   ├── AuthInput.jsx
│   │   ├── AuthLayout.jsx
│   │   ├── Header.jsx
│   │   └── ProtectedRoute.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── LandingPage.jsx
│   │   ├── Login.jsx
│   │   └── SignUp.jsx
│   ├── services/
│   │   └── authService.js
│   ├── styles/
│   │   └── auth.css
│   ├── utils/
│   │   └── validation.js
│   ├── App.jsx
│   └── main.jsx
├── backend/
│   ├── migrations/
│   ├── models/user.py
│   ├── routes/auth.py
│   ├── tests/test_auth.py
│   ├── utils/
│   │   ├── security.py
│   │   └── validators.py
│   ├── app.py
│   ├── config.py
│   ├── extensions.py
│   ├── requirements.txt
│   └── .env.example
├── .env.example
├── vite.config.js
└── package.json
```

---

## Local Setup on Windows (VS Code)

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.11+ recommended)
- **MySQL Server** (8.0+ or MariaDB compatible with `PyMySQL`)

### 1. Automated MySQL & Environment Setup (Recommended)

With `MySQL80` running on `localhost:3306`, run the interactive setup helper from the project root (`GlowNest/`):

```powershell
backend\.venv\Scripts\python.exe backend\setup_mysql.py
```

This securely prompts (masked input) for your MySQL `root` password, creates `glownest_db` and a dedicated `glownest_user`, generates `backend\.env` with a strong random `SECRET_KEY`, and runs `flask db upgrade`.

### 1b. Manual MySQL Database Setup (Alternative)

Open MySQL Workbench, MySQL Shell, or Command Prompt and run:

```sql
CREATE DATABASE IF NOT EXISTS glownest_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 2. Configure Backend Environment & Install Dependencies

Open the project folder in **VS Code**, then open a **Terminal** (`Ctrl + ~` — Command Prompt or PowerShell):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend\.env` and set your local values:
- `SECRET_KEY` (generate one using: `python -c "import secrets; print(secrets.token_hex(32))"`)
- `DB_USER` and `DB_PASSWORD` (your MySQL credentials for `glownest_db`)

> **Note:** On Windows PowerShell, if script execution is restricted when activating `.venv`, either run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or execute `.\.venv\Scripts\python.exe` directly without activation.

### 3. Run Database Migrations

From the `backend` directory (with `backend\.env` configured):

```powershell
$env:FLASK_APP = "app:app"
.\.venv\Scripts\python.exe -m flask db upgrade
```

This applies the Alembic migrations in `backend/migrations/` to create the `users` and `user_sessions` tables in `glownest_db`.

### 4. Start the Flask Backend Server

From the `backend` directory:

```powershell
.\.venv\Scripts\python.exe app.py
```

The backend API runs at `http://127.0.0.1:5000`.

### 5. Install Frontend Dependencies & Start Vite Dev Server

Open a **second Terminal** in VS Code at the project root (`GlowNest/`):

```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:5000` automatically so HTTP-only cookies and CSRF tokens work seamlessly on the same origin.

---

## Verification Commands

- **Frontend Lint & Build**:
  ```powershell
  npm.cmd run lint
  npm.cmd run build
  ```
- **Backend Automated Tests**:
  ```powershell
  backend\.venv\Scripts\python.exe -m pytest backend/tests -v
  ```

---

## Authentication API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/auth/csrf` | Issues signed CSRF token & cookie |
| `POST` | `/api/auth/signup` | Validates input, hashes password (Argon2id), creates user |
| `POST` | `/api/auth/login` | Verifies credentials, regenerates session ID, sets HTTP-only cookie |
| `POST` | `/api/auth/logout` | Revokes server-side session & clears cookie |
| `GET` | `/api/auth/me` | Returns authenticated user info or `401` |
| `GET` | `/api/dashboard` | Protected sample endpoint verifying `@login_required` |
| `GET` | `/api/products` | Public paginated product catalogue (`?category=face-care\|hair-care\|body-care&page=1&limit=24`) |
| `GET` / `PUT` | `/api/profile` | Retrieve or save authenticated user's profile & completion status |
| `GET` | `/api/profile/completion` | Retrieve dynamic profile completion percentage |
| `GET` | `/api/user/products` | Authenticated product catalogue with DB filtering, search, sorting & pagination |
| `GET` | `/api/user/products/filters` | Dynamic filter metadata from MySQL (`priceRange`, `brands`, `subcategories`, `suitableTypes`, `concerns`) |
| `GET` | `/api/user/products/categories` | Live product counts per category |
| `GET` | `/api/user/products/matched` | Products matched from MySQL using saved user profile preferences |
| `GET` | `/api/user/products/:productId` | Complete customer-facing product details |

---

## Product Dataset Import & Placeholder Images

### Import CSV Products into MySQL

With `MySQL80` running and `backend\.env` configured, run:

```powershell
backend\.venv\Scripts\python.exe backend\import_products.py
```

The importer validates all 11 columns in `backend/data/skincare_all_products.csv`, normalizes categories (`Face Care`, `Hair Care`, `Body Care`), prevents duplicates on `product_id`, and preserves manually updated `image` values if re-run with empty CSV `Image` cells.

### Replacing Placeholder Images Later

1. Place original product image files under `public/assets/products/` (or use valid HTTPS image URLs).
2. Update the `image` column in the `products` MySQL table (e.g., `/assets/products/gn002.jpg`) or populate the `Image` column in a CSV and re-run `import_products.py`.
3. If `image` is empty/NULL or fails to load, the frontend automatically falls back to the matching subcategory SVG in `public/assets/products/placeholders/`.
