# Planova AI

**Tagline:** *Your vision. Our intelligence.*

Planova AI helps users plan celebrations and events with AI-generated recommendations, practical budgets, preparation timelines, task checklists, and vendor organization.

---

## 1. Project Overview & Progress

- [x] **Phase 1: Project Audit & Setup** — Canonical directory structure, baseline configuration, environment templates.
- [x] **Phase 2: Frontend Foundation** — React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, responsive layout, and theme tokens.
- [x] **Phase 3: Backend Foundation** — FastAPI application, Pydantic v2 schemas, validation rules, CORS, and health monitoring endpoints.
- [x] **Phase 4: Database Architecture & Migrations** — PostgreSQL & SQLite schema design, SQLAlchemy 2.x ORM models, Alembic migrations, and database session injection.
- [x] **Phase 5: AI Integration** — OpenRouter integration for the free `google/gemma-4-31b-it:free` model, structured event plan generation, prompt engineering, output validation, and automated tests.
- [x] **Phase 6: Full-Stack Integration & Authentication** — JWT authentication, scrypt password hashing, multi-tenant user data isolation, protected routes, and an editorial event-planning redesign (warm ivory, charcoal typography, and muted sage/forest-green accents).

---

## 2. Technology Stack

### Frontend
- **Framework:** React 18 with TypeScript & Vite
- **Styling:** Tailwind CSS with custom editorial theme tokens (warm ivory, charcoal, sage/forest-green)
- **Icons:** `lucide-react`
- **Charts:** Recharts
- **Testing:** Vitest

### Backend
- **Framework:** FastAPI with Python 3.11+
- **Authentication:** JWT (HS256) Bearer tokens & NIST/OWASP scrypt password hashing
- **Data Validation:** Pydantic v2
- **ORM & Database:** SQLAlchemy 2.x, psycopg 3, PostgreSQL (or SQLite for local dev/testing)
- **Migrations:** Alembic
- **Testing:** Pytest & pytest-asyncio

---

## 3. Getting Started

### Prerequisites
- Python 3.11 or higher
- Node.js 18+ and npm
- PostgreSQL 14+ (local installation, Docker, or hosted Supabase) or local SQLite

### 3.1 Backend Setup

1. Navigate to the backend directory:
   ```powershell
   cd backend
   ```

2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

3. Configure environment variables:
   ```powershell
   cp .env.example .env
   ```
   Configure your credentials in `.env`:
   - `OPENROUTER_API_KEY`: OpenRouter API key (backend only)
   - `SECRET_KEY`: A secure random secret key for signing JWTs
   - `DATABASE_URL`:
     - Local SQLite: `sqlite:///./planova.db`
     - Local PostgreSQL: `postgresql+psycopg://postgres:your_password@localhost:5432/planova_db`
     - Hosted Supabase: `postgresql+psycopg://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres`

4. Run database migrations:
   ```powershell
   python -m alembic upgrade head
   ```

5. Start the API server:
   ```powershell
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

6. Verify API health:
   Navigate to `http://localhost:8000/api/v1/health` or view Swagger docs at `http://localhost:8000/docs`.

### 3.2 Frontend Setup

1. Navigate to the frontend directory:
   ```powershell
   cd frontend
   ```

2. Install dependencies:
   ```powershell
   npm install
   ```

3. Start development server:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

---

## 4. Authentication & Security

- **Endpoints:**
  - `POST /api/v1/auth/signup`: Create a new user account (returns JWT token and profile).
  - `POST /api/v1/auth/login`: Authenticate email and password.
  - `GET /api/v1/auth/me`: Retrieve currently authenticated user profile.
  - `POST /api/v1/auth/forgot-password`: Request password reset instructions.
- **Data Isolation:** All events and associated resources (budget items, tasks, vendors, guests) are strictly isolated by the authenticated user's ID (`owner_id`).
- **Route Protection:** Frontend routes are secured with `ProtectedRoute` guards that redirect unauthenticated visitors to `/login`.

---

## 5. Running Automated Tests

### Backend Tests
```powershell
cd backend
python -m pytest -v
```
Validates:
- Authentication, JWT token verification, scrypt hashing, and `/auth/me`.
- Cross-user data isolation and tenant protection.
- Event lifecycle, monetary calculations (`Numeric(12, 2)`), cascade deletes.
- AI planning input validation and response parsing.

### Frontend Tests
```powershell
cd frontend
npm run test
npm run typecheck
```

---

## 6. Docker & Containerization

Planova AI is fully containerized with production-ready Dockerfiles and `docker-compose.yml`.

### Quick Start with Docker Compose
```powershell
# 1. Copy environment template and set your OPENROUTER_API_KEY
Copy-Item .env.example .env

# 2. Start PostgreSQL, FastAPI backend, and Nginx frontend
docker compose up --build
```

- **Frontend Application:** [http://localhost:3000](http://localhost:3000)
- **Backend API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Database (PostgreSQL):** `localhost:5432`

---

## 7. Cloud Deployment (Render)

Planova includes a complete `render.yaml` Blueprint specification for 1-click cloud deployment.

### 1-Click Blueprint Deploy:
1. Push your repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com/), click **New +** -> **Blueprint**.
3. Select your repository.
4. Provide your `OPENROUTER_API_KEY` when prompted and click **Apply**.

Render will automatically provision:
- **Managed PostgreSQL Database** (`planova-db`)
- **FastAPI Web Service** (`planova-backend`) with automatic database linking and Alembic migrations
- **Vite React Static Site** (`planova-frontend`) with global CDN distribution and SPA routing

For detailed manual setup, custom domains, and troubleshooting, see the [Deployment Guide](file:///c:/projects/Planova/docs/deployment.md).

---

## 8. License

MIT
