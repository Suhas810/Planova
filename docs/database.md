# Planova AI — Database Architecture & Schema Specification

## 1. Overview

Planova AI utilizes PostgreSQL for persistent relational data storage. The database layer is accessed via **SQLAlchemy 2.x** with the **psycopg 3** driver and managed through **Alembic** schema migrations.

All database files, migrations, seed data, and schema definitions reside inside the canonical `database/` directory.

---

## 2. Entity Relational Design

```mermaid
erDiagram
    EVENTS ||--o{ BUDGET_ITEMS : "contains"
    EVENTS ||--o{ TASKS : "schedules"
    EVENTS ||--o{ VENDORS : "contracts"
    EVENTS ||--o{ GUESTS : "invites"

    EVENTS {
        uuid id PK
        varchar title
        varchar event_type
        text description
        date event_date
        varchar timezone
        varchar location
        integer guest_count
        varchar currency
        numeric budget
        varchar status
        varchar owner_id
        timestamptz created_at
        timestamptz updated_at
    }

    BUDGET_ITEMS {
        uuid id PK
        uuid event_id FK
        varchar category
        varchar item_name
        numeric planned_amount
        numeric actual_amount
        varchar currency
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    TASKS {
        uuid id PK
        uuid event_id FK
        varchar title
        text description
        timestamptz due_date
        varchar status
        boolean is_completed
        varchar priority
        varchar category
        timestamptz created_at
        timestamptz updated_at
    }

    VENDORS {
        uuid id PK
        uuid event_id FK
        varchar name
        varchar category
        text contact_info
        varchar email
        varchar phone
        varchar website
        numeric estimated_cost
        numeric actual_cost
        varchar status
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    GUESTS {
        uuid id PK
        uuid event_id FK
        varchar name
        varchar email
        varchar rsvp_status
        text dietary_notes
        integer plus_ones
        text notes
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 3. Data Dictionary

### 3.1 `events`
Primary entity representing events, celebrations, and gatherings.
- `id` (UUID, PK): Auto-generated unique identifier.
- `title` (VARCHAR(150), NOT NULL): Event title or name. Indexed.
- `event_type` (VARCHAR(50), NOT NULL): Checked against `('wedding', 'birthday', 'anniversary', 'corporate', 'dinner_party', 'baby_shower', 'gala', 'other')`.
- `description` (TEXT, NULL): Aesthetic vision, narrative, or planner notes.
- `event_date` (DATE, NOT NULL): Target date of the event. Indexed.
- `timezone` (VARCHAR(50), NOT NULL, DEFAULT 'UTC'): Event local timezone.
- `location` (VARCHAR(255), NULL): Physical address or venue description.
- `guest_count` (INTEGER, NOT NULL): Checked `guest_count > 0`.
- `currency` (VARCHAR(3), NOT NULL, DEFAULT 'USD'): ISO 4217 currency code.
- `budget` (NUMERIC(12, 2), NOT NULL, DEFAULT 0.00): Overall budget envelope. Checked `budget >= 0`.
- `status` (VARCHAR(50), NOT NULL, DEFAULT 'planning'): Checked `status IN ('planning', 'confirmed', 'completed', 'cancelled')`. Indexed.
- `owner_id` (VARCHAR(100), NULL): User/account reference for ownership and multi-tenant RLS. Indexed.
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW()): Record creation timestamp. Indexed DESC.
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW()): Last modification timestamp.

### 3.2 `budget_items`
Tracks budgeted line items and incurred expenses per event.
- `id` (UUID, PK): Primary key.
- `event_id` (UUID, FK -> `events.id`, ON DELETE CASCADE, NOT NULL): Indexed.
- `category` (VARCHAR(100), NOT NULL): Expense category (e.g., Venue, Catering, Photography). Indexed.
- `item_name` (VARCHAR(150), NOT NULL): Line item title.
- `planned_amount` (NUMERIC(12, 2), NOT NULL, DEFAULT 0.00): Estimated target cost. Checked `>= 0`.
- `actual_amount` (NUMERIC(12, 2), NULL): Invoiced or actual paid expense. Checked `IS NULL OR actual_amount >= 0`.
- `currency` (VARCHAR(3), NOT NULL, DEFAULT 'USD'): Inherited from parent event.
- `notes` (TEXT, NULL): Vendor terms or payment details.
- `created_at` / `updated_at` (TIMESTAMPTZ, NOT NULL).

### 3.3 `tasks`
Milestones and actionable checklists for event preparation.
- `id` (UUID, PK): Primary key.
- `event_id` (UUID, FK -> `events.id`, ON DELETE CASCADE, NOT NULL): Indexed.
- `title` (VARCHAR(200), NOT NULL): Task action title.
- `description` (TEXT, NULL): Task details or instructions.
- `due_date` (TIMESTAMPTZ, NULL): Deadline timestamp. Indexed.
- `status` (VARCHAR(50), NOT NULL, DEFAULT 'todo'): Checked `IN ('todo', 'in_progress', 'completed')`.
- `is_completed` (BOOLEAN, NOT NULL, DEFAULT FALSE): Toggle for task completion.
- `priority` (VARCHAR(20), NOT NULL, DEFAULT 'medium'): Checked `IN ('low', 'medium', 'high', 'urgent')`.
- `category` (VARCHAR(100), NULL): Sub-category matching planning facets.
- `created_at` / `updated_at` (TIMESTAMPTZ, NOT NULL).

### 3.4 `vendors`
Event suppliers, caterers, photographers, and entertainment partners.
- `id` (UUID, PK): Primary key.
- `event_id` (UUID, FK -> `events.id`, ON DELETE CASCADE, NOT NULL): Indexed.
- `name` (VARCHAR(150), NOT NULL): Business or individual name.
- `category` (VARCHAR(100), NOT NULL): Supplier category. Indexed.
- `contact_info` (TEXT, NULL): Overview of contact channels.
- `email` (VARCHAR(255), NULL) / `phone` (VARCHAR(50), NULL) / `website` (VARCHAR(255), NULL).
- `estimated_cost` (NUMERIC(12, 2), NULL): Checked `IS NULL OR estimated_cost >= 0`.
- `actual_cost` (NUMERIC(12, 2), NULL): Checked `IS NULL OR actual_cost >= 0`.
- `status` (VARCHAR(50), NOT NULL, DEFAULT 'researching'): Checked `IN ('researching', 'contacted', 'booked', 'declined')`. Indexed.
- `notes` (TEXT, NULL): Proposals, contracts, or package terms.
- `created_at` / `updated_at` (TIMESTAMPTZ, NOT NULL).

### 3.5 `guests`
Attendee list, RSVPs, plus-ones, and dietary restrictions.
- `id` (UUID, PK): Primary key.
- `event_id` (UUID, FK -> `events.id`, ON DELETE CASCADE, NOT NULL): Indexed.
- `name` (VARCHAR(150), NOT NULL): Full guest name.
- `email` (VARCHAR(255), NULL): Guest contact email.
- `rsvp_status` (VARCHAR(50), NOT NULL, DEFAULT 'pending'): Checked `IN ('pending', 'attending', 'declined', 'tentative')`.
- `dietary_notes` (TEXT, NULL): Special dietary requirements or allergies.
- `plus_ones` (INTEGER, NOT NULL, DEFAULT 0): Checked `>= 0`.
- `notes` (TEXT, NULL): Seating notes or family grouping.
- `created_at` / `updated_at` (TIMESTAMPTZ, NOT NULL).

---

## 4. Migration & Operation Procedures

Detailed migration commands, configuration guidelines, and seed scripts are documented in [`database/README.md`](file:///c:/projects/Planova/database/README.md).
