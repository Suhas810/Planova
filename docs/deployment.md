# Planova AI — Deployment Guide

This guide details how to deploy **Planova AI** to **Render** and how to run or test the full stack using **Docker** and **Docker Compose**.

---

## 1. Architecture Overview

Planova AI consists of three core components in production:
1. **Frontend**: Vite + React Single-Page Application (SPA), served either as a Render Static Site via CDN or in an Nginx Docker container.
2. **Backend**: FastAPI Python REST API providing AI planning endpoints, authentication, and CRUD business logic.
3. **Database**: PostgreSQL (managed Render Postgres or self-hosted container).
4. **AI Inference**: OpenRouter chat completions using the free `google/gemma-4-31b-it:free` model by default.

```
                    ┌─────────────────────────┐
                    │      Render CDN /       │
                    │   Static Site / Nginx   │
                    │   (Planova Frontend)    │
                    └────────────┬────────────┘
                                 │
                     HTTPS / REST API Requests
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │     Render Web Service  │
                    │      (FastAPI App)      │
                    └──────┬────────────┬─────┘
                           │            │
            PostgreSQL Pool│            │OpenRouter
                           │            │Chat Completions
                           ▼            ▼
             ┌────────────────┐     ┌───────────────────────┐
             │ Managed        │     │ OpenRouter API        │
             │ PostgreSQL DB  │     │ (Gemma 4 31B, free)   │
             └────────────────┘     └───────────────────────┘
```

---

## 2. Deploying on Render

Render offers two deployment approaches:
- **Approach A: Render Blueprint (`render.yaml`)** — Fully automated, provisions DB, Backend, and Frontend in one click.
- **Approach B: Manual Setup via Dashboard** — Configure services individually.

### Approach A: 1-Click Blueprint Deployment (Recommended)

Planova includes a pre-configured `render.yaml` at the root of the repository.

1. **Push your code to GitHub or GitLab**:
   Ensure your repository is up to date and contains `render.yaml`.
2. **Log in to [Render](https://dashboard.render.com/)**:
   Sign in or create an account.
3. **Create a Blueprint Instance**:
   - In the top-right header, click **New +** and select **Blueprint**.
   - Connect your GitHub repository (`Planova`).
   - Render will parse `render.yaml` and display the three resources to be created:
     - `planova-db` (PostgreSQL Database)
     - `planova-backend` (FastAPI Web Service)
     - `planova-frontend` (Vite Static Site)
4. **Configure Secrets**:
   - Provide your **OpenRouter API key** (`OPENROUTER_API_KEY`) when prompted.
   - Render will automatically generate a secure `SECRET_KEY` for JWT tokens and automatically link `DATABASE_URL`.
5. **Click "Apply"**:
   Render will build and deploy all services simultaneously. Once deployed:
   - Your frontend will be live at: `https://planova-frontend.onrender.com`
   - Your backend will be live at: `https://planova-backend.onrender.com`

---

### Approach B: Manual Render Setup

If you prefer to configure services manually via the Render dashboard:

#### Step 1: Create PostgreSQL Database
1. Go to **New +** -> **PostgreSQL**.
2. **Name**: `planova-db`
3. **Database**: `planova_db`
4. **User**: `planova_user`
5. **Region**: Choose closest to you (e.g., Oregon or Frankfurt).
6. **Plan**: Free.
7. Click **Create Database**.
8. Copy the **Internal Database URL** (e.g., `postgresql://planova_user:...@dpg-...:5432/planova_db`).

#### Step 2: Create Backend Web Service
1. Go to **New +** -> **Web Service**.
2. Connect your Git repository.
3. Configure settings:
   - **Name**: `planova-backend`
   - **Root Directory**: `backend`
   - **Language / Runtime**: `Python 3`
   - **Build Command**:
     ```bash
     pip install -r requirements.txt && alembic -c ../alembic.ini upgrade head
     ```
   - **Start Command**:
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Health Check Path**: `/health`
4. **Environment Variables**:
   | Key | Value / Source |
   |---|---|
   | `PYTHON_VERSION` | `3.11.9` |
   | `ENVIRONMENT` | `production` |
   | `DATABASE_URL` | *Paste your Internal Database URL from Step 1* |
   | `SECRET_KEY` | *Generate a 32+ character random string* |
   | `OPENROUTER_API_KEY` | *Your OpenRouter API key* |
   | `OPENROUTER_MODEL` | `google/gemma-4-31b-it:free` |
   | `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` |
   | `FRONTEND_ORIGIN` | `https://planova-frontend.onrender.com` *(or your frontend URL)* |
5. Click **Create Web Service**. Wait for the deployment to finish and verify that `https://<backend-name>.onrender.com/health` returns status `healthy`.

#### Step 3: Create Frontend Static Site
1. Go to **New +** -> **Static Site**.
2. Connect your Git repository.
3. Configure settings:
   - **Name**: `planova-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. **Environment Variables**:
   | Key | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-backend-name>.onrender.com/api/v1` |
5. **Redirects/Rewrites (Important for React Router SPA)**:
   - Go to **Redirects / Rewrites** in the service settings.
   - Add a rewrite rule:
     - **Source**: `/*`
     - **Destination**: `/index.html`
     - **Action**: `Rewrite`
6. Click **Create Static Site**.

---

## 3. Running with Docker Locally

Planova AI provides production Dockerfiles and a `docker-compose.yml` for local testing and self-hosting.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Quick Start with Docker Compose

1. **Create your environment configuration**:
   Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
   Add your `OPENROUTER_API_KEY` to `.env`.

2. **Build and launch all services**:
   ```powershell
   docker compose up --build
   ```

3. **Access the application**:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
   - **Backend Health Check**: [http://localhost:8000/health](http://localhost:8000/health)
   - **PostgreSQL Database**: `localhost:5432`

4. **Stop the containers**:
   ```powershell
   docker compose down
   ```
   *(To wipe the local PostgreSQL database volume as well, run `docker compose down -v`)*

---

### Building Individual Docker Images

#### Backend Container
```powershell
# From the repository root:
docker build -f backend/Dockerfile -t planova-backend .

# Run standalone:
docker run -p 8000:8000 --env-file backend/.env planova-backend
```

#### Frontend Container
```powershell
# From the repository root:
docker build -t planova-frontend ./frontend --build-arg VITE_API_BASE_URL=http://localhost:8000/api/v1

# Run standalone:
docker run -p 3000:80 planova-frontend
```

---

## 4. Production Environment Variables Reference

| Variable | Scope | Purpose | Example |
|---|---|---|---|
| `OPENROUTER_API_KEY` | Backend | OpenRouter API key | Set privately in the backend environment |
| `OPENROUTER_MODEL` | Backend | OpenRouter model ID | `google/gemma-4-31b-it:free` |
| `OPENROUTER_BASE_URL` | Backend | OpenRouter API base URL | `https://openrouter.ai/api/v1` |
| `DATABASE_URL` | Backend | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `SECRET_KEY` | Backend | JWT encryption key | Long random string (32+ chars) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | JWT session duration | `10080` (7 days) |
| `FRONTEND_ORIGIN` | Backend | Allowed CORS origins (comma-separated) | `https://planova-frontend.onrender.com` |
| `PORT` | Backend | HTTP Port (injected by Render) | `8000` (local) or `10000` (Render) |
| `ENVIRONMENT` | Backend | Environment mode | `production` or `development` |
| `VITE_API_BASE_URL` | Frontend | Backend API endpoint | `https://planova-backend.onrender.com/api/v1` |

---

## 5. Troubleshooting & FAQ

### 1. Database URL scheme (`postgres://` vs `postgresql+psycopg://`)
Render provides database connection strings starting with `postgres://` or `postgresql://`. Planova AI's configuration (`config.py:get_normalized_database_url`) **automatically normalizes** these strings to `postgresql+psycopg://` and handles special characters in passwords. No manual string manipulation is necessary.

### 2. Render Free Tier "Cold Starts"
On Render's free tier, backend web services spin down after 15 minutes of inactivity. When a request comes in:
- The initial wake-up may take **30 to 50 seconds**.
- Subsequent requests respond in milliseconds.
- Planova AI's API client includes a **30-second bounded timeout with automated user-friendly notifications** during initial wake-up.

### 3. Client-Side Routing Returns 404 on Refresh
If refreshing a page like `/events` or `/budget` returns a Render 404:
- Make sure the rewrite rule `/* -> /index.html` is configured in Render Static Site **Redirects/Rewrites** (or defined in `render.yaml`).
- When using Docker/Nginx, this is handled by `try_files $uri $uri/ /index.html;` in `frontend/nginx.conf`.

### 4. CORS Errors
Planova AI automatically permits all Render subdomains matching `https://*.onrender.com` in addition to `localhost` and `127.0.0.1`. If using a custom domain (e.g., `https://myplanova.com`), add your custom domain to `FRONTEND_ORIGIN` in the backend environment variables.
