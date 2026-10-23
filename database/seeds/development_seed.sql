-- =============================================================================
-- Planova AI — Development Seed Data
-- ENVIRONMENT: DEVELOPMENT / LOCAL TESTING ONLY
-- DO NOT RUN IN PRODUCTION
-- =============================================================================

-- Clean existing development data (safe for local reset)
-- Commented out by default to avoid accidental data loss.
-- TRUNCATE TABLE guests, vendors, tasks, budget_items, events CASCADE;

-- Fixed UUIDs for predictable development references
DO $$
DECLARE
    v_wedding_id UUID := 'a0000000-0000-0000-0000-000000000001';
    v_corp_id UUID    := 'a0000000-0000-0000-0000-000000000002';
BEGIN

    -- 1. Insert Development Events
    INSERT INTO events (id, title, event_type, description, event_date, timezone, location, guest_count, currency, budget, status, owner_id)
    VALUES 
    (
        v_wedding_id,
        'Elena & Marcus Autumn Wedding',
        'wedding',
        'Rustic vineyard celebration with candlelit dinner, acoustic music, and golden autumn florals.',
        '2026-11-14',
        'America/Los_Angeles',
        'Willow Creek Vineyard, Napa Valley',
        120,
        'USD',
        18000.00,
        'planning',
        'dev-user-001'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO events (id, title, event_type, description, event_date, timezone, location, guest_count, currency, budget, status, owner_id)
    VALUES 
    (
        v_corp_id,
        'Acme Corp Annual Product Launch',
        'corporate',
        'Annual corporate keynote showcasing new product features, followed by catered networking mixer.',
        '2026-12-05',
        'America/New_York',
        'Downtown Innovation Hub, Boston',
        200,
        'USD',
        7500.00,
        'confirmed',
        'dev-user-002'
    )
    ON CONFLICT (id) DO NOTHING;

    -- 2. Insert Development Budget Items (Planned & Incurred)
    INSERT INTO budget_items (id, event_id, category, item_name, planned_amount, actual_amount, currency, notes)
    VALUES
    (
        'b0000000-0000-0000-0000-000000000001',
        v_wedding_id,
        'Venue',
        'Vineyard Rental & Ceremony Pavilion',
        6500.00,
        6200.00,
        'USD',
        'Includes 8-hour access, outdoor ceremony pavilion, and bridal suite'
    ),
    (
        'b0000000-0000-0000-0000-000000000002',
        v_wedding_id,
        'Catering',
        'Plated 3-Course Dinner & Bar Service',
        5200.00,
        NULL,
        'USD',
        '120 guests at estimated $40/head plus bar service'
    ),
    (
        'b0000000-0000-0000-0000-000000000003',
        v_wedding_id,
        'Photography',
        'Full Day Photography & Digital Gallery',
        2400.00,
        2400.00,
        'USD',
        '8 hours coverage with second shooter'
    ),
    (
        'b0000000-0000-0000-0000-000000000004',
        v_wedding_id,
        'Florals & Decor',
        'Centerpieces, Bridal Bouquet & Arch',
        1800.00,
        NULL,
        'USD',
        'Seasonal autumn foliage and neutral blooms'
    ),
    (
        'b0000000-0000-0000-0000-000000000005',
        v_corp_id,
        'AV & Staging',
        'Projector, Microphones & Livestream Rig',
        3000.00,
        2850.00,
        'USD',
        'Dual wireless mics and 4K recording'
    ),
    (
        'b0000000-0000-0000-0000-000000000006',
        v_corp_id,
        'Catering',
        'Hors doeuvres & Artisan Beverages',
        3500.00,
        NULL,
        'USD',
        'Passed appetizers for 200 attendees'
    )
    ON CONFLICT (id) DO NOTHING;

    -- 3. Insert Development Tasks
    INSERT INTO tasks (id, event_id, title, description, due_date, status, is_completed, priority, category)
    VALUES
    (
        'c0000000-0000-0000-0000-000000000001',
        v_wedding_id,
        'Finalize Floral Color Palette & Arrangements',
        'Confirm seasonal dahlias, eucalyptus, and table centerpiece count with florist.',
        '2026-10-25 17:00:00+00',
        'todo',
        false,
        'high',
        'Decor'
    ),
    (
        'c0000000-0000-0000-0000-000000000002',
        v_wedding_id,
        'Schedule Menu Tasting with Caterer',
        'Sample entrée selections and pair with local vineyard Pinot Noir.',
        '2026-10-18 14:00:00+00',
        'completed',
        true,
        'medium',
        'Catering'
    ),
    (
        'c0000000-0000-0000-0000-000000000003',
        v_wedding_id,
        'Send Digital RSVPs to Extended Family',
        'Email invitations and update guest dietary tracking sheet.',
        '2026-10-30 18:00:00+00',
        'in_progress',
        false,
        'urgent',
        'Invitations'
    ),
    (
        'c0000000-0000-0000-0000-000000000004',
        v_corp_id,
        'Test Slide Decks & Stage Teleprompter',
        'Dry run with keynote speakers and technician.',
        '2026-12-04 15:00:00+00',
        'todo',
        false,
        'high',
        'Technical'
    )
    ON CONFLICT (id) DO NOTHING;

    -- 4. Insert Development Vendors
    INSERT INTO vendors (id, event_id, name, category, contact_info, email, phone, website, estimated_cost, actual_cost, status, notes)
    VALUES
    (
        'd0000000-0000-0000-0000-000000000001',
        v_wedding_id,
        'Golden Hour Visuals',
        'Photography',
        'Lead photographer: Sarah Jenkins. Prefers email communication.',
        'sarah@goldenhourvisuals.example.com',
        '+1-555-019-2834',
        'https://goldenhourvisuals.example.com',
        2400.00,
        2400.00,
        'booked',
        'Deposit paid. Shot list agreed.'
    ),
    (
        'd0000000-0000-0000-0000-000000000002',
        v_wedding_id,
        'Bloom & Twig Floral Art',
        'Florist',
        'Studio based in St. Helena. Available for on-site morning setup.',
        'hello@bloomandtwig.example.com',
        '+1-555-014-9981',
        'https://bloomandtwig.example.com',
        1800.00,
        NULL,
        'contacted',
        'Initial mood board shared.'
    ),
    (
        'd0000000-0000-0000-0000-000000000003',
        v_corp_id,
        'SoundWave Pro Audio Visual',
        'AV & Staging',
        'Boston technical crew. Provides delivery, setup, and sound engineer.',
        'sales@soundwavepro.example.com',
        '+1-555-017-3321',
        'https://soundwavepro.example.com',
        3000.00,
        2850.00,
        'booked',
        'Contract executed. On-site engineer included.'
    )
    ON CONFLICT (id) DO NOTHING;

    -- 5. Insert Development Guests
    INSERT INTO guests (id, event_id, name, email, rsvp_status, dietary_notes, plus_ones)
    VALUES
    (
        'e0000000-0000-0000-0000-000000000001',
        v_wedding_id,
        'Maya Lin',
        'maya.lin@example.com',
        'attending',
        'Gluten-free entrée requested',
        1
    ),
    (
        'e0000000-0000-0000-0000-000000000002',
        v_wedding_id,
        'David Thorne',
        'david.thorne@example.com',
        'attending',
        'Nut allergy',
        0
    ),
    (
        'e0000000-0000-0000-0000-000000000003',
        v_wedding_id,
        'Rachel Vance',
        'rachel.vance@example.com',
        'declined',
        NULL,
        0
    )
    ON CONFLICT (id) DO NOTHING;

END $$;
