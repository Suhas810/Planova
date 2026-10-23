# Planova AI — PostgreSQL Database Architecture & Migrations

This directory contains the canonical database schema, Alembic migrations, development seeds, and documentation for **Planova AI**.

---

## 1. Relational Schema Architecture

The database architecture is designed with strict normalization, cascade deletion behaviors, explicit decimal representations for monetary amounts, and robust check constraints.

### Entities

| Entity | Table Name | Description | Key Constraints & Types |
| :--- | :--- | :--- | :--- |
| **Events** | `events` | Primary planned event or celebration | UUID PK, Check (`guest_count > 0`), Check (`budget >= 0`), `Numeric(12, 2)` budget, status/type validation |
| **Budget Items** | `budget_items` | Planned cost items and actual expenses | UUID PK, FK -> `events.id` (CASCADE), Check (`planned_amount >= 0`, `actual_amount >= 0`), `Numeric(12, 2)` |
| **Tasks** | `tasks` | Preparation timeline milestones & checklist | UUID PK, FK -> `events.id` (CASCADE), Check priority & status, index on `due_date` |
| **Vendors** | `vendors` | Service providers, caterers, photographers | UUID PK, FK -> `events.id` (CASCADE), Check (`estimated_cost >= 0`), `Numeric(12, 2)` estimates |
| **Guests** | `guests` | Attendees, RSVPs, and dietary notes | UUID PK, FK -> `events.id` (CASCADE), Check (`plus_ones >= 0`), RSVP status validation |

### Monetary Precision
All monetary allocations (`budget`, `planned_amount`, `actual_amount`, `estimated_cost`, `actual_cost`) use `NUMERIC(12, 2)` columns in PostgreSQL and Python `Decimal` in application code. Floating-point types (`Float`, `Double`, `Real`) are strictly prohibited to avoid rounding errors.

---

## 2. Directory Structure

```text
database/
├── migrations/
│   ├── versions/
│   │   └── 001_initial_schema.py   # Alembic revision for 5 core tables
│   ├── env.py                      # Migration environment runtime
│   └── script.py.mako              # Revision file template
├── seeds/
│   ├── development_seed.sql        # Development-only sample seed data
│   └── seed.py                     # Python seed execution runner
├── schema.sql                      # Direct PostgreSQL DDL script
└── README.md                       # This architecture guide
```

---

## 3. Environment & Database Configuration

Database connection settings are configured via `DATABASE_URL` in `backend/.env`.

### Supported Connection Formats

#### Local PostgreSQL
```bash
# Standard local PostgreSQL installation or Docker
DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5432/planova_db
```

#### Hosted PostgreSQL (Supabase)
```bash
# Supabase Transaction Pooler (port 6543) or Session Pooler (port 5432)
DATABASE_URL=postgresql+psycopg://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres
```

> [!NOTE]
> The backend automatically normalizes `postgres://` or `postgresql://` URIs to `postgresql+psycopg://` to ensure compatibility with `psycopg 3` and SQLAlchemy 2.x.
>
> If `DATABASE_URL` is omitted, the API backend boots normally into decoupled mode: health checks remain operational and database-dependent operations return clean HTTP 503 errors.

---

## 4. Setting Up Local PostgreSQL (Optional)

If using a local PostgreSQL database via Windows PowerShell:

### Using Docker:
```powershell
docker run --name planova-postgres -e POSTGRES_DB=planova_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
```

### Using Local PostgreSQL CLI (`psql`):
```powershell
psql -U postgres -c "CREATE DATABASE planova_db;"
```

---

## 5. Running Alembic Migrations

You can run Alembic commands from either the project root or the `backend/` directory.

### Apply Migrations to Latest Head
```powershell
# From project root:
python -m alembic upgrade head

# Or from backend/:
cd backend
python -m alembic upgrade head
```

### Inspect Migration Status
```powershell
# Check current revision in the database
python -m alembic current

# Check available head revisions
python -m alembic heads

# View revision history
python -m alembic history --verbose
```

### Preview SQL Without Applying (Offline Mode)
```powershell
# Generate SQL script for upgrade without connecting to a database
python -m alembic upgrade head --sql

# Generate SQL script for downgrade
python -m alembic downgrade 001_initial_schema:base --sql
```

### Rollback / Downgrade
```powershell
# Rollback one migration
python -m alembic downgrade -1

# Rollback all migrations to empty base
python -m alembic downgrade base
```

---

## 6. Standalone SQL Schema

If you prefer applying the schema directly without Alembic (e.g. in the Supabase Dashboard SQL Editor or using `psql`):

```powershell
psql -U postgres -d planova_db -f database/schema.sql
```

The file [`database/schema.sql`](file:///c:/projects/Planova/database/schema.sql) contains the complete PostgreSQL DDL including comments, constraints, and indexes.

---

## 7. Development Seed Data

Sample development data is located in [`database/seeds/development_seed.sql`](file:///c:/projects/Planova/database/seeds/development_seed.sql).

> [!CAUTION]
> Development seed data is strictly for local and staging environments. Never insert seed records into a production database.

### Running the Seeder:
```powershell
# 1. Ensure DATABASE_URL is set in backend/.env
# 2. Run the seed runner script:
python database/seeds/seed.py
```

Or using `psql`:
```powershell
psql -U postgres -d planova_db -f database/seeds/development_seed.sql
```

---

## 8. Running Database Tests

Automated unit tests validate model metadata, foreign key cascades, check constraints, monetary column types, URL normalization, and unconfigured database resilience without requiring an active PostgreSQL instance.

```powershell
# Run backend test suite
cd backend
python -m pytest tests/test_models.py tests/test_db_config.py tests/test_db_session.py -v
```
