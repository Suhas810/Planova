-- =============================================================================
-- Planova AI — Relational Database Schema (PostgreSQL)
-- Canonical schema representing Events, Budget Items, Tasks, Vendors, and Guests.
-- Compatible with local PostgreSQL (v14+) and hosted Supabase PostgreSQL.
-- =============================================================================

-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 0. Users Table (Authentication)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);
COMMENT ON TABLE users IS 'User accounts with salted cryptographic password hashes';

-- -----------------------------------------------------------------------------
-- 1. Events Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(150) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    location VARCHAR(255),
    guest_count INTEGER NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    budget NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'planning',
    owner_id VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_events_guest_count_positive CHECK (guest_count > 0),
    CONSTRAINT chk_events_budget_non_negative CHECK (budget >= 0),
    CONSTRAINT chk_events_status_valid CHECK (status IN ('planning', 'confirmed', 'completed', 'cancelled')),
    CONSTRAINT chk_events_type_valid CHECK (event_type IN ('wedding', 'birthday', 'anniversary', 'corporate', 'dinner_party', 'baby_shower', 'gala', 'other'))
);

CREATE INDEX IF NOT EXISTS ix_events_title ON events (title);
CREATE INDEX IF NOT EXISTS ix_events_event_date ON events (event_date);
CREATE INDEX IF NOT EXISTS ix_events_status ON events (status);
CREATE INDEX IF NOT EXISTS ix_events_owner_id ON events (owner_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at_desc ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_owner_status ON events (owner_id, status);

COMMENT ON TABLE events IS 'Primary event entity representing planned celebrations and gatherings';
COMMENT ON COLUMN events.id IS 'Unique UUID primary key';
COMMENT ON COLUMN events.title IS 'Human-readable event title or name';
COMMENT ON COLUMN events.event_type IS 'Category: wedding, birthday, corporate, etc.';
COMMENT ON COLUMN events.budget IS 'Total allocated budget envelope (Numeric decimal)';
COMMENT ON COLUMN events.owner_id IS 'Owner account reference for authentication and RLS policies';

-- -----------------------------------------------------------------------------
-- 2. Budget Items Table (Expenses)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budget_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    planned_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    actual_amount NUMERIC(12, 2),
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_budget_items_planned_amount_non_negative CHECK (planned_amount >= 0),
    CONSTRAINT chk_budget_items_actual_amount_non_negative CHECK (actual_amount IS NULL OR actual_amount >= 0)
);

CREATE INDEX IF NOT EXISTS ix_budget_items_event_id ON budget_items (event_id);
CREATE INDEX IF NOT EXISTS ix_budget_items_category ON budget_items (category);
CREATE INDEX IF NOT EXISTS idx_budget_items_event_category ON budget_items (event_id, category);

COMMENT ON TABLE budget_items IS 'Expense line items and budget category allocations';
COMMENT ON COLUMN budget_items.planned_amount IS 'Planned budget estimate (Numeric)';
COMMENT ON COLUMN budget_items.actual_amount IS 'Actual invoice or payment amount (Numeric)';

-- -----------------------------------------------------------------------------
-- 3. Tasks Table (Timeline & Preparation Checklist)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    status VARCHAR(50) NOT NULL DEFAULT 'todo',
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    category VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_tasks_priority_valid CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    CONSTRAINT chk_tasks_status_valid CHECK (status IN ('todo', 'in_progress', 'completed'))
);

CREATE INDEX IF NOT EXISTS ix_tasks_event_id ON tasks (event_id);
CREATE INDEX IF NOT EXISTS ix_tasks_due_date ON tasks (due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_event_status ON tasks (event_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_event_due_date ON tasks (event_id, due_date);

COMMENT ON TABLE tasks IS 'Preparation timeline milestones and task checklist';
COMMENT ON COLUMN tasks.priority IS 'Priority classification: low, medium, high, urgent';
COMMENT ON COLUMN tasks.status IS 'Progress state: todo, in_progress, completed';

-- -----------------------------------------------------------------------------
-- 4. Vendors Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    contact_info TEXT,
    email VARCHAR(255),
    phone VARCHAR(50),
    website VARCHAR(255),
    estimated_cost NUMERIC(12, 2),
    actual_cost NUMERIC(12, 2),
    status VARCHAR(50) NOT NULL DEFAULT 'researching',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_vendors_estimated_cost_non_negative CHECK (estimated_cost IS NULL OR estimated_cost >= 0),
    CONSTRAINT chk_vendors_actual_cost_non_negative CHECK (actual_cost IS NULL OR actual_cost >= 0),
    CONSTRAINT chk_vendors_status_valid CHECK (status IN ('researching', 'contacted', 'booked', 'declined'))
);

CREATE INDEX IF NOT EXISTS ix_vendors_event_id ON vendors (event_id);
CREATE INDEX IF NOT EXISTS ix_vendors_category ON vendors (category);
CREATE INDEX IF NOT EXISTS ix_vendors_status ON vendors (status);
CREATE INDEX IF NOT EXISTS idx_vendors_event_category ON vendors (event_id, category);

COMMENT ON TABLE vendors IS 'Event service providers, venues, and suppliers';
COMMENT ON COLUMN vendors.estimated_cost IS 'AI or user initial estimate (not a verified booking)';

-- -----------------------------------------------------------------------------
-- 5. Guests Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    rsvp_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    dietary_notes TEXT,
    plus_ones INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_guests_rsvp_status_valid CHECK (rsvp_status IN ('pending', 'attending', 'declined', 'tentative')),
    CONSTRAINT chk_guests_plus_ones_non_negative CHECK (plus_ones >= 0)
);

CREATE INDEX IF NOT EXISTS ix_guests_event_id ON guests (event_id);
CREATE INDEX IF NOT EXISTS idx_guests_event_rsvp ON guests (event_id, rsvp_status);

COMMENT ON TABLE guests IS 'Event attendee list, RSVPs, and dietary requirements';
