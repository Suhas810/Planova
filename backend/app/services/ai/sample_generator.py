"""Deterministic sample event plan generator for offline testing, demos, and graceful fallback.

Generates highly contextual, input-specific celebration blueprints tailored to the user's
event type, guest count, budget, currency, location, theme, and special requirements.
All generated plans are explicitly labeled as sample data (is_sample=True).
"""

from datetime import datetime, timezone
from decimal import Decimal
from typing import Dict, List, Tuple

from app.schemas.event import EventType
from app.schemas.planner import (
    EventPlanRequest,
    EventPlanResponse,
    PlanBudgetItem,
    PlanTaskItem,
    PlanTimelinePhase,
    PlanVendorRecommendation,
    PlanVenueSuggestion,
)

# -----------------------------------------------------------------------------
# 1. Event-specific budget allocations: (Category, Item Name, Pct, Note)
# -----------------------------------------------------------------------------
EVENT_BUDGET_TEMPLATES: Dict[EventType, List[Tuple[str, str, float, str]]] = {
    EventType.WEDDING: [
        ("Venue", "Main Reception Hall & Ceremonial Grounds", 35.0, "Book Friday or Sunday for potential 15-20% venue discount."),
        ("Catering", "Plated Dinner & Open Bar Service", 28.0, "Limit bar to signature cocktails, craft beer, and select wines."),
        ("Photography", "Full-Day Photography & Highlight Reel", 12.0, "Select a package with digital rights rather than bundled heavy photo albums."),
        ("Floral & Decor", "Ceremony Arch, Centerpieces & Lighting", 10.0, "Repurpose ceremony floral arrangements for the reception head table."),
        ("Entertainment", "Live Band or Master DJ with Sound Rig", 8.0, "Book a DJ with live percussionist for high energy at a fraction of a 10-piece band cost."),
        ("Contingency", "Event Buffer & Gratuities", 7.0, "Retain 7% for unexpected guest count shifts or weather adjustments."),
    ],
    EventType.BIRTHDAY: [
        ("Venue", "Private Event Loft or Lounge Rental", 30.0, "Check if daytime or afternoon rental offers off-peak hourly rates."),
        ("Catering", "Gourmet Small Bites, Food Stations & Cake", 32.0, "Opt for interactive food stations rather than formal seated courses."),
        ("Decor & Styling", "Custom Balloon Installations & Lighting", 12.0, "Focus high-impact decor on a single statement photo backdrop."),
        ("Entertainment", "Live DJ, Sound & Party Lighting", 14.0, "Prepare a curated playlist for cocktail hour to reduce DJ performance hours."),
        ("Favors & Media", "Polaroid Guestbook & Keepsake Favors", 6.0, "Combine photo station with guest takeaway for double value."),
        ("Contingency", "Incidental Reserve", 6.0, "Covers last-minute dietary accommodations or extra bar tab."),
    ],
    EventType.CORPORATE: [
        ("Venue & Facilities", "Conference Center or Premium Hotel Hall", 32.0, "Negotiate complimentary meeting Wi-Fi and discounted room blocks."),
        ("Catering", "Executive Luncheon, Break Snacks & Beverages", 28.0, "Continuous beverage stations maintain focus and avoid waste."),
        ("AV & Production", "Stage LED Display, Microphones & Livestream", 18.0, "Use in-house AV if provided without mandatory outside technician fees."),
        ("Signage & Swag", "Branded Welcome Kits & Wayfinding", 10.0, "Choose sustainable, useful items (e.g. branded tech gear or notebooks)."),
        ("Speakers & Program", "Keynote Honorarium & Coordination", 7.0, "Invite industry partners or panel discussions for dynamic programming."),
        ("Contingency", "Technical & Operational Buffer", 5.0, "Covers overtime AV rates or unexpected attendee additions."),
    ],
    EventType.ANNIVERSARY: [
        ("Venue", "Historic Estate or Waterfront Dining Room", 34.0, "Select a venue with natural ambiance to minimize supplementary styling costs."),
        ("Catering", "Multi-Course Tasting Menu & Champagne Toast", 32.0, "Pair a curated 4-course menu with local vineyard selections."),
        ("Photography", "Portrait Session & Event Documentation", 12.0, "Include an intimate golden-hour portrait session before guest arrivals."),
        ("Decor & Music", "Acoustic String Duo & Candlelight Florals", 14.0, "Candlelight creates romance at a lower floral volume requirement."),
        ("Contingency", "Celebration Buffer", 8.0, "Reserved for extra vintage wine or transit arrangements."),
    ],
    EventType.DINNER_PARTY: [
        ("Catering & Chef", "Private Chef Multi-Course Dinner", 42.0, "Private chef service ensures restaurant-quality experience in an intimate setting."),
        ("Wine & Spirits", "Curated Wine Pairings & Digestifs", 22.0, "Source directly from local boutique importers for superior value."),
        ("Table Styling", "Custom Linens, Floral Runners & Tableware", 16.0, "Renting luxury tableware elevates the table without storage hassle."),
        ("Ambience", "Acoustic Background Music & Ambient Lights", 10.0, "Subtle dimmable uplighting and curated playlists build evening warmth."),
        ("Contingency", "Hospitality Buffer", 10.0, "Allows for premium cheese course or bespoke dessert addition."),
    ],
    EventType.BABY_SHOWER: [
        ("Venue", "Sunlit Garden Cafe or Private Tea Room", 28.0, "Choose a venue with abundant natural light for memorable photos."),
        ("Catering", "Afternoon Tea, Brunch Bites & Mocktail Bar", 34.0, "Curated mocktail bar and delicate finger foods are universally popular."),
        ("Styling & Florals", "Pastel Floral Arch & Sweetheart Backdrop", 18.0, "Faux-floral mixed with fresh greenery reduces cost while maintaining fullness."),
        ("Games & Favors", "Interactive Station & Bespoke Favors", 10.0, "Design memorable personalized favors like botanical bath salts or potted succulents."),
        ("Contingency", "Event Buffer", 10.0, "Accommodates additional gift storage or weather changes."),
    ],
    EventType.GALA: [
        ("Venue & Ballroom", "Grand Ballroom or Architectural Landmark", 35.0, "Landmark buildings offer prestige that drives ticket attendance."),
        ("Banquet & Wine", "Plated Gala Dinner & Premium Open Bar", 30.0, "Tiered sponsorship packages can underwrite beverage costs."),
        ("Lighting & AV", "Architectural Uplighting, Stage & Sound", 15.0, "Dramatic lighting transforms large spaces cost-effectively."),
        ("Entertainment", "Featured Performers & Auctioneer", 12.0, "A charismatic professional auctioneer reliably multiplies fundraising yield."),
        ("Collateral & Gifts", "Gala Program Books & VIP Gifting", 8.0, "Digital programs with QR codes reduce printing overhead."),
    ],
}

DEFAULT_BUDGET_TEMPLATE: List[Tuple[str, str, float, str]] = [
    ("Venue", "Primary Event Space Rental", 35.0, "Verify included setup and breakdown hours in the venue agreement."),
    ("Catering & Bar", "Food Service & Beverage Package", 30.0, "Choose seasonal menus to lower ingredient costs."),
    ("Production & AV", "Sound, Microphones & Lighting Rig", 12.0, "Test audio coverage across all seating zones before doors open."),
    ("Design & Decor", "Thematic Styling, Centerpieces & Signage", 12.0, "Coordinate colors with venue architecture to reduce needed decor volume."),
    ("Media & Staff", "Photography & Onsite Coordination", 6.0, "Hire an experienced day-of coordinator for seamless timing."),
    ("Contingency", "Emergency & Incidental Reserve", 5.0, "Essential for unexpected changes or overtime."),
]

# -----------------------------------------------------------------------------
# 2. Event-specific preparation timelines: (Phase Name, Timeframe, Milestones)
# -----------------------------------------------------------------------------
EVENT_TIMELINE_TEMPLATES: Dict[EventType, List[Tuple[str, str, List[str]]]] = {
    EventType.WEDDING: [
        ("Phase 1: Vision & Venue", "9-12 Months Out", [
            "Confirm ceremony and reception grounds; execute venue contract.",
            "Establish master wedding budget and allocate category caps.",
            "Hire primary wedding planner, photographer, and videographer.",
        ]),
        ("Phase 2: Creative & Styling", "5-8 Months Out", [
            "Schedule wedding menu tasting and craft cocktail selection.",
            "Design bridal florals, ceremonial arch, and tabletop mockups.",
            "Launch digital wedding portal and send save-the-date notifications.",
        ]),
        ("Phase 3: RSVPs & Logistics", "6-8 Weeks Out", [
            "Finalize formal invitations and track guest attendance counts.",
            "Confirm run of show, ceremony script, and reception music cues.",
            "Conduct walk-through with venue coordinator and lead vendors.",
        ]),
        ("Phase 4: Wedding Week & Nuptials", "Week Of & Wedding Day", [
            "Finalize seating chart and deliver place cards to venue staff.",
            "Conduct wedding rehearsal and distribute vendor gratuities.",
            "Execute seamless day-of timeline from bridal prep to grand exit.",
        ]),
    ],
    EventType.CORPORATE: [
        ("Phase 1: Objectives & Venue", "4-6 Months Out", [
            "Secure convention facility, keynote hall, and breakout spaces.",
            "Define conference agenda, track topics, and keynote roster.",
            "Launch corporate sponsor prospectus and registration portal.",
        ]),
        ("Phase 2: Tech & Production", "8-12 Weeks Out", [
            "Conduct technical site survey for stage LED wall and live streaming.",
            "Confirm speaker travel itineraries, slide formats, and technical riders.",
            "Finalize executive lunch and continuous coffee/snack menu.",
        ]),
        ("Phase 3: Collateral & Operations", "3-4 Weeks Out", [
            "Lock attendee roster, print badges, and configure check-in kiosks.",
            "Assemble welcome bags and digital companion conference app.",
            "Rehearse stage transitions and audio cues with AV director.",
        ]),
        ("Phase 4: Summit Execution", "Week Of & Conference Day", [
            "Oversee vendor load-in, stage rigging, and lighting soundcheck.",
            "Manage live stage timetable, sponsor acknowledgments, and Q&A.",
            "Distribute post-summit attendee feedback survey and session recordings.",
        ]),
    ],
    EventType.BIRTHDAY: [
        ("Phase 1: Theme & Venue", "6-8 Weeks Out", [
            "Reserve private loft, venue lounge, or outdoor party terrace.",
            "Select creative theme, color palette, and entertainment style.",
            "Send digital invitations and monitor RSVP tally.",
        ]),
        ("Phase 2: Culinary & Music", "3-4 Weeks Out", [
            "Confirm gourmet finger-food menu, mocktail/cocktail list, and custom cake.",
            "Consult with DJ on playlist preferences, must-plays, and peak-hour tracks.",
            "Order customized statement photo backdrop and balloon installations.",
        ]),
        ("Phase 3: Final Details", "1-2 Weeks Out", [
            "Finalize guest headcount with caterer and bakery.",
            "Assemble interactive photo guestbook or instant camera station.",
            "Confirm vendor delivery windows and venue access schedule.",
        ]),
        ("Phase 4: Party Day", "Day Of", [
            "Coordinate venue styling, backdrop assembly, and floral placement.",
            "Conduct soundcheck with DJ and test ambient lighting presets.",
            "Welcome guests, initiate signature drinks, and celebrate milestone.",
        ]),
    ],
    EventType.ANNIVERSARY: [
        ("Phase 1: Setting & Ambiance", "8-12 Weeks Out", [
            "Select romantic historic estate, waterfront salon, or private dining room.",
            "Determine guest list size and celebratory toast program.",
            "Engage acoustic musicians or classical string duo.",
        ]),
        ("Phase 2: Culinary & Memories", "4-6 Weeks Out", [
            "Curate multi-course fine dining menu with sommelier wine pairings.",
            "Assemble commemorative photo retrospective and memory album.",
            "Dispatch personalized anniversary invitations.",
        ]),
        ("Phase 3: Refinements", "2-3 Weeks Out", [
            "Review floral centerpieces, candlelight distribution, and linen rentals.",
            "Confirm toast speakers and musical selections for grand entrance.",
            "Finalize headcount and dietary requirements with culinary team.",
        ]),
        ("Phase 4: Celebration Evening", "Day Of", [
            "Host golden-hour portrait session prior to guest arrivals.",
            "Enjoy intimate champagne reception, commemorative toasts, and dinner.",
            "Present anniversary keepsake favors to attending loved ones.",
        ]),
    ],
    EventType.DINNER_PARTY: [
        ("Phase 1: Concept & Chef", "3-4 Weeks Out", [
            "Commission private chef and craft seasonal multi-course tasting menu.",
            "Select boutique wine pairings and digestif selections.",
            "Send intimate dinner invitations and capture dietary restrictions.",
        ]),
        ("Phase 2: Table Scenography", "1-2 Weeks Out", [
            "Reserve artisan stoneware, glassware, and pressed linen napkins.",
            "Design low-profile floral runners permitting easy cross-table conversation.",
            "Curate a mellow 4-hour background jazz/acoustic dining playlist.",
        ]),
        ("Phase 3: Sourcing & Setup", "2-3 Days Out", [
            "Chef procures fresh local market ingredients and specialty provisions.",
            "Deep-clean dining salon and inspect stemware clarity.",
            "Set ambient dimmable lighting and unscented taper candles.",
        ]),
        ("Phase 4: Dinner Service", "Evening Of", [
            "Chef begins kitchen mise-en-place 2 hours before arrival.",
            "Welcome guests with amuse-bouche and aperitif cocktail.",
            "Execute unhurried multi-course dinner service and conversation.",
        ]),
    ],
    EventType.BABY_SHOWER: [
        ("Phase 1: Theme & Space", "6-8 Weeks Out", [
            "Book sunlit cafe, tea room, or garden patio.",
            "Select whimsical pastel theme and verify gift registry link.",
            "Dispatch invitations to close family and friends.",
        ]),
        ("Phase 2: Activities & Treats", "3-4 Weeks Out", [
            "Plan engaging, tasteful celebration games and keepsake activities.",
            "Order artisanal dessert platter, custom cupcakes, and mocktail supplies.",
            "Design photo arch with balloons or botanical florals.",
        ]),
        ("Phase 3: Preparations", "1-2 Weeks Out", [
            "Confirm guest headcount and dietary requests.",
            "Assemble thank-you favors and gift station with signage.",
            "Review day-of schedule to keep mom-to-be comfortable and relaxed.",
        ]),
        ("Phase 4: Shower Gathering", "Day Of", [
            "Setup dessert display, gift area, and greeting signage.",
            "Enjoy mocktails, sweet treats, and celebratory laughter.",
            "Package gifts and leftover treats for parents-to-be.",
        ]),
    ],
    EventType.GALA: [
        ("Phase 1: Vision & Committee", "6-9 Months Out", [
            "Secure prestigious civic ballroom, museum, or landmark venue.",
            "Establish fundraising targets, corporate sponsor packages, and honorary chairs.",
            "Book master of ceremonies, auctioneer, and headliner entertainment.",
        ]),
        ("Phase 2: Outreach & Sales", "3-5 Months Out", [
            "Launch ticket sales, corporate table sponsorships, and patron invitations.",
            "Procure high-value live and silent auction experiences.",
            "Design formal printed invitation suites and digital program.",
        ]),
        ("Phase 3: Production & Protocol", "4-6 Weeks Out", [
            "Finalize four-course banquet service and wine underwriting.",
            "Draft minute-by-minute gala script, video cues, and honoree citations.",
            "Test mobile bidding platform and checkout logistics.",
        ]),
        ("Phase 4: Gala Evening", "Week Of & Night Of", [
            "Complete stage rigging, dramatic architectural uplighting, and soundcheck.",
            "Host VIP sponsor reception followed by red carpet patron entry.",
            "Execute fundraising appeal, live auction, and victory celebration.",
        ]),
    ],
}

DEFAULT_TIMELINE_TEMPLATE: List[Tuple[str, str, List[str]]] = [
    ("Phase 1: Core Foundation", "3-6 Months Out", [
        "Select and book primary event venue.",
        "Establish overall budget and key supplier requirements.",
        "Outline master agenda and attendee communication schedule.",
    ]),
    ("Phase 2: Supplier Engagement", "6-8 Weeks Out", [
        "Contract food & beverage service, photography, and entertainment.",
        "Finalize visual styling, room layout, and required equipment.",
        "Send invitations and manage attendee confirmations.",
    ]),
    ("Phase 3: Operational Logistics", "2-3 Weeks Out", [
        "Lock final guest count with catering and venue coordinators.",
        "Review run of show, delivery windows, and contingency plans.",
        "Prepare directional signage and briefing documents.",
    ]),
    ("Phase 4: Day-of Delivery", "Week Of & Event Day", [
        "Perform technical walk-through and inspect setup.",
        "Execute event according to planned timeline.",
        "Oversee post-event breakdown and supplier settlement.",
    ]),
]

# -----------------------------------------------------------------------------
# 3. Event-specific task checklists: (Title, Priority, Category, Deadline)
# -----------------------------------------------------------------------------
EVENT_TASK_TEMPLATES: Dict[EventType, List[Tuple[str, str, str, str]]] = {
    EventType.WEDDING: [
        ("Sign contract and submit deposit for ceremony & reception venue", "urgent", "Venue", "9-12 months out"),
        ("Engage lead wedding photographer & videographer team", "high", "Photography", "8-10 months out"),
        ("Schedule catering tasting session and select signature cocktails", "high", "Catering", "4-6 months out"),
        ("Order custom wedding invitations and dispatch RSVP cards", "high", "Invitations", "8-10 weeks out"),
        ("Finalize bridal bouquet, ceremony floral arch, and table centerpieces", "medium", "Florals", "4-6 weeks out"),
        ("Review song playlist, first dance selection, and sound rider with DJ/Band", "medium", "Music", "3 weeks out"),
        ("Create final seating chart and submit dietary requirements to venue", "high", "Logistics", "2 weeks out"),
        ("Prepare day-of vendor tip envelopes and emergency bridal kit", "low", "Coordination", "3 days out"),
    ],
    EventType.CORPORATE: [
        ("Confirm convention center or auditorium booking and technical rider", "urgent", "Venue & Facilities", "4-6 months out"),
        ("Contract keynote speakers and confirm presentation topics", "high", "Programming", "3-4 months out"),
        ("Publish conference website and open attendee registration", "high", "Marketing", "8-10 weeks out"),
        ("Finalize AV production contract: stage LED display, livestream, lapel audio", "urgent", "AV & Tech", "6-8 weeks out"),
        ("Approve executive luncheon menu, coffee breaks, and dietary labeling", "medium", "Catering", "3-4 weeks out"),
        ("Order conference badges, lanyards, and welcome materials", "medium", "Signage & Swag", "2-3 weeks out"),
        ("Conduct technical dry run and speaker slide checks", "high", "Operations", "1 day out"),
    ],
    EventType.BIRTHDAY: [
        ("Reserve private party lounge or loft venue space", "urgent", "Venue", "6-8 weeks out"),
        ("Confirm small-bites catering menu and order custom birthday cake", "high", "Catering", "3-4 weeks out"),
        ("Book party DJ and share must-play musical genres", "high", "Entertainment", "3-4 weeks out"),
        ("Order personalized balloon garland, photo backdrop, and LED sign", "medium", "Decor", "2 weeks out"),
        ("Send digital invitations with RSVP cutoff date", "high", "Guest Management", "3-4 weeks out"),
        ("Set up Polaroid camera station, guestbook, and prop box", "low", "Coordination", "2 days out"),
    ],
    EventType.ANNIVERSARY: [
        ("Reserve private estate or scenic dining room", "urgent", "Venue", "8-10 weeks out"),
        ("Select multi-course gourmet dinner menu with wine pairings", "high", "Catering", "4-6 weeks out"),
        ("Hire portrait photographer for golden-hour documentary session", "high", "Photography", "4-6 weeks out"),
        ("Book acoustic string duo or classical guitarist for dinner music", "medium", "Entertainment", "3-4 weeks out"),
        ("Curate commemorative memory photo album and guest favors", "medium", "Keepsakes", "2 weeks out"),
        ("Confirm guest count and champagne toast timing with venue maitre d'", "high", "Coordination", "1 week out"),
    ],
    EventType.DINNER_PARTY: [
        ("Book private chef and design seasonal tasting courses", "urgent", "Catering", "3-4 weeks out"),
        ("Select complementary wine pairings and welcome aperitif", "high", "Beverage", "2 weeks out"),
        ("Reserve luxury tableware, linen napkins, and wine stemware", "medium", "Rentals", "1-2 weeks out"),
        ("Order low-profile floral table runners and unscented candles", "medium", "Table Styling", "1 week out"),
        ("Finalize guest list and verify all dietary restrictions with chef", "high", "Hospitality", "5 days out"),
    ],
    EventType.BABY_SHOWER: [
        ("Reserve sunlit tea room or garden terrace venue", "urgent", "Venue", "6-8 weeks out"),
        ("Order custom dessert table, cupcakes, and savory brunch bites", "high", "Catering", "3-4 weeks out"),
        ("Order floral photo arch, balloon backdrop, and welcome easel", "medium", "Decor", "2-3 weeks out"),
        ("Prepare baby shower games, gift registry cards, and prize favors", "medium", "Activities", "1-2 weeks out"),
        ("Confirm RSVPs and prep gift display table with sign-in book", "high", "Logistics", "1 week out"),
    ],
    EventType.GALA: [
        ("Sign grand ballroom lease and secure liquor licensing permits", "urgent", "Venue", "6-9 months out"),
        ("Approve corporate sponsor prospectus and launch patron sales", "urgent", "Sponsorship", "5-7 months out"),
        ("Contract professional auctioneer and live entertainment ensemble", "high", "Programming", "3-5 months out"),
        ("Coordinate lighting design, stage backdrop, and audio engineering", "high", "Production", "2-3 months out"),
        ("Finalize 4-course banquet menu, wine underwriting, and VIP seating", "high", "Catering", "4-6 weeks out"),
        ("Rehearse run of show, auction item cues, and stage presentations", "urgent", "Operations", "2 days out"),
    ],
}

DEFAULT_TASK_TEMPLATE: List[Tuple[str, str, str, str]] = [
    ("Confirm primary venue contract and deposit", "urgent", "Venue", "3+ months out"),
    ("Select and book catering and beverage supplier", "high", "Catering", "6-8 weeks out"),
    ("Dispatch attendee invitations and track RSVPs", "high", "Guest Management", "4-6 weeks out"),
    ("Finalize event decor, lighting, and audio equipment", "medium", "Production", "3-4 weeks out"),
    ("Confirm final attendance numbers with venue and caterer", "high", "Logistics", "1-2 weeks out"),
    ("Review day-of schedule and supplier contact sheet", "medium", "Coordination", "3 days out"),
]

# -----------------------------------------------------------------------------
# 4. Event-specific venue suggestions: (Name, Type, Notes, Cost Tier)
# -----------------------------------------------------------------------------
EVENT_VENUE_TEMPLATES: Dict[EventType, List[Tuple[str, str, str, str]]] = {
    EventType.WEDDING: [
        ("The Glasshouse Conservatory & Botanical Grounds", "Botanical Glasshouse", "Sun-drenched glass pavilion, curated rose gardens, and private bridal dressing suites for {guest_count} guests.", "$$$$"),
        ("The Heritage Stone Manor & Courtyard", "Historic Estate", "Architectural stone arches, romantic outdoor ceremony lawn, and vaulted reception hall accommodating {guest_count} guests.", "$$$"),
    ],
    EventType.CORPORATE: [
        ("Metropolitan Convention Hall & Innovation Auditorium", "Convention Center", "Equipped with multi-gigabit fiber, tiered auditorium, breakout classrooms, and broadcast streaming for {guest_count} attendees.", "$$$"),
        ("The Grand Tech Hub & Executive Mezzanine", "Urban Summit Center", "Contemporary industrial architecture, integrated high-output stage displays, and networking lounges for {guest_count} participants.", "$$$$"),
    ],
    EventType.BIRTHDAY: [
        ("The Penthouse Loft & Skyline Terrace", "Private Urban Loft", "Sweeping panoramic city views, built-in ambient lighting, DJ sound rigging, and open cocktail terrace for {guest_count} guests.", "$$$"),
        ("The Garden Speakeasy & Courtyard", "Boutique Lounge", "Moody vintage ambiance, velvet lounge seating, craft cocktail bar, and heated brick patio suited for {guest_count} partygoers.", "$$"),
    ],
    EventType.ANNIVERSARY: [
        ("The Lakeside Pavilion & Rose Terrace", "Waterfront Estate", "Timeless waterside setting, golden-hour photo terrace, and private banquet room designed for an intimate gathering of {guest_count}.", "$$$$"),
        ("The Chandelier Vaults & Dining Salon", "Historic Wine Cellar", "Subtle candlelight, brick barrel-vaulted ceilings, and sommelier-curated dining space for {guest_count} guests.", "$$$"),
    ],
    EventType.DINNER_PARTY: [
        ("Private Chef Studio & Live-Edge Atelier", "Culinary Studio", "Open interactive kitchen, custom live-edge dining table, and professional cookware for {guest_count} diners.", "$$$"),
        ("The Secluded Pergola Dining Terrace", "Outdoor Dining Pavilion", "Lush olive trees, festoon lighting, and acoustic privacy creating a cozy setting for {guest_count} guests.", "$$"),
    ],
    EventType.BABY_SHOWER: [
        ("The Sunlit Garden Cafe & Conservatory", "Sunlit Cafe & Patio", "Floor-to-ceiling windows, natural greenery, and flexible pastel seating suited for {guest_count} attendees.", "$$"),
        ("The Heritage Tea Room & Courtyard", "Historic Tea Salon", "Charming vintage porcelain, afternoon tea service, and garden access for celebrating with {guest_count} guests.", "$$"),
    ],
    EventType.GALA: [
        ("The Grand Civic Ballroom & Colonnade", "Architectural Landmark", "Soaring 30-foot ceilings, gilded detailing, banquet stage, and red-carpet entryway for {guest_count} gala patrons.", "$$$$"),
        ("The Modern Museum Grand Atrium", "Contemporary Museum Hall", "Striking architectural angles, ambient spotlighting, and gallery access for an exclusive summit of {guest_count}.", "$$$$"),
    ],
}

DEFAULT_VENUE_TEMPLATE: List[Tuple[str, str, str, str]] = [
    ("The Grand Pavilion at {location_str}", "Indoor & Garden Space", "Flexible multi-purpose layout with natural lighting, suited for groups of {guest_count}.", "$$$"),
    ("The Urban Loft & Skylight Gallery", "Contemporary Event Loft", "Open floor plan, high ceilings, and modular seating adaptable to {guest_count} attendees.", "$$"),
]

# -----------------------------------------------------------------------------
# 5. Event-specific vendor recommendations: (Category, Description, Cost Pct, Tips)
# -----------------------------------------------------------------------------
EVENT_VENDOR_TEMPLATES: Dict[EventType, List[Tuple[str, str, float, str]]] = {
    EventType.WEDDING: [
        ("Catering & Hospitality", "Plated multi-course dinner service and champagne bar for {guest_count} wedding guests", 0.28, "Verify food safety certificates, vegetarian/allergy handling, and server-to-guest ratio (target 1:10)."),
        ("Photography & Cinematography", "Full-day wedding storytelling with highlight film and digital gallery", 0.12, "Review complete full-day galleries from similar seasons to evaluate lighting consistency."),
        ("Floral & Scenography", "Ceremony floral arch, wedding party bouquets, and reception table centerpieces", 0.10, "Ask about seasonal local blooms to maximize fullness while staying within budget."),
        ("Entertainment & Live Music", "Ceremony acoustic musicians and reception party band / DJ", 0.08, "Verify sound amplification permits and venue decibel cutoff times."),
    ],
    EventType.CORPORATE: [
        ("AV & Production Engineering", "Stage LED backdrop, wireless lapel microphones, and live broadcast switcher", 0.18, "Ensure a dedicated on-site AV technician is present throughout all keynote sessions."),
        ("Executive Corporate Catering", "Continuous coffee/tea stations, executive luncheon, and networking reception for {guest_count} attendees", 0.28, "Require clear ingredient labeling for gluten-free, vegan, and common allergens."),
        ("Branding, Stage & Swag", "Eco-friendly stage backdrops, directional digital signage, and attendee badge printing", 0.10, "Select recyclable materials and digital companion apps to minimize physical paper waste."),
        ("Corporate Media & Photography", "Rapid-turnaround keynote and networking photos for press releases and corporate social media", 0.07, "Contract for same-day select photos to support live event social posting."),
    ],
    EventType.BIRTHDAY: [
        ("Culinary Stations & Cake", "Gourmet sliders, small bites, cocktail bar, and custom multi-tiered celebration cake for {guest_count} guests", 0.32, "Schedule a cake tasting session and verify venue refrigeration capacity."),
        ("DJ & Nightlife Sound", "Open-format DJ with sound rig and synchronized ambient party lighting", 0.14, "Provide a 'must-play' and 'do-not-play' list at least 2 weeks in advance."),
        ("Decor & Photo Backdrop", "Custom organic balloon installation, neon sign, and photo backdrop", 0.12, "Confirm venue wall-attachment rules before commissioning large installations."),
        ("Interactive Media / Photobooth", "360-degree video booth or instant print Polaroid station with props", 0.06, "Ensure instant digital sharing capability (AirDrop / QR code) for attendees."),
    ],
    EventType.ANNIVERSARY: [
        ("Fine Dining & Sommelier", "Multi-course seasonal tasting menu with curated vintage wine pairings for {guest_count} guests", 0.32, "Arrange a private pre-event tasting with the head sommelier."),
        ("Documentary Portraiture", "Intimate golden-hour portrait session and celebratory banquet coverage", 0.12, "Request candid photo samples capturing emotional moments and candid guest toasts."),
        ("Acoustic Ambiance", "Live acoustic string duo or classical guitar accompaniment during cocktails and dinner", 0.14, "Confirm repertoire covers classic romantic selections and personal favorite songs."),
    ],
    EventType.DINNER_PARTY: [
        ("Private Chef Service", "Dedicated chef creating custom 5-course artisanal tasting dinner for {guest_count} diners", 0.42, "Confirm kitchen equipment compatibility and clean-up protocol with the chef."),
        ("Fine Wine & Spirits Importer", "Sommelier-selected reserve wines paired to each course", 0.22, "Source directly through boutique distributors for superior value and provenance."),
        ("Table Styling & Rentals", "Handmade ceramic dinnerware, crystal glassware, and French linen rentals", 0.16, "Check delivery and post-event dirty dish return policies."),
    ],
    EventType.BABY_SHOWER: [
        ("Afternoon Tea & Catering", "Artisan tea sandwiches, delicate pastries, and signature mocktail bar for {guest_count} guests", 0.34, "Ensure all cheeses and deli items are pregnancy-safe and pasteurized."),
        ("Pastel Florals & Backdrop", "Sweetheart chair backdrop, pastel balloon garland, and floral photo arch", 0.18, "Coordinate colors with mom-to-be's nursery or requested palette."),
        ("Custom Bakery & Sweets", "Custom decorated baby shower sugar cookies, cupcakes, and mini tarts", 0.10, "Order individual packaging for guests to take treats home as favors."),
    ],
    EventType.GALA: [
        ("Banquet Culinary & Cellar", "Plated four-course gala dinner and premium champagne service for {guest_count} patrons", 0.30, "Conduct formal tasting with the gala committee and verify dietary card system."),
        ("Architectural Lighting & AV", "Dramatic ballroom uplighting, dual projection screens, and stage audio", 0.15, "Perform an audio check across all ballroom zones to guarantee crystal-clear speeches."),
        ("Featured Entertainment & Auctioneer", "Professional benefit auctioneer and featured 8-piece gala orchestra", 0.12, "Choose an auctioneer with proven record in benefit fundraising yield."),
    ],
}

DEFAULT_VENDOR_TEMPLATE: List[Tuple[str, str, float, str]] = [
    ("Catering & Hospitality", "Full-service food & beverage service for {guest_count} attendees", 0.30, "Verify venue insurance and dietary flexibility."),
    ("Photography & Media", "Professional event photography with high-res digital gallery", 0.12, "Review portfolio examples from similar event sizes."),
    ("Staging & Production", "Sound, stage lighting, and visual equipment", 0.12, "Confirm technical operator coverage throughout event."),
]

# -----------------------------------------------------------------------------
# 6. Event-specific food & guest experience ideas
# -----------------------------------------------------------------------------
EVENT_IDEAS_TEMPLATES: Dict[EventType, Tuple[List[str], List[str]]] = {
    EventType.WEDDING: (
        [
            "Late-night gourmet slider and truffle fry station to energize dancing guests.",
            "Signature 'His & Hers' craft cocktails paired with custom engraved stirrers.",
            "Interactive oyster shucking or artisan grazing table during cocktail hour.",
            "Champagne tower pour during the reception kickoff.",
        ],
        [
            "Live audio guestbook vintage rotary phone for voicemail messages.",
            "Acoustic soloist playing contemporary love songs as guests take their seats.",
            "Personalized calligraphy escort cards with individual handwritten thank-you notes.",
            "Sparkler or biodegradable petal grand exit celebration.",
        ],
    ),
    EventType.CORPORATE: (
        [
            "Barista-attended espresso and matcha bar running continuously throughout the summit.",
            "Healthy artisanal grain bowls and sustainable farm-to-desk lunch boxes.",
            "Afternoon recharge station with cold-pressed juices, protein bites, and nitro cold brew.",
            "Closing networking cocktail reception with craft beer and local wine pairings.",
        ],
        [
            "Interactive digital audience polling and live Q&A displayed on main stage LED wall.",
            "Dedicated quiet lounge zone equipped with high-speed charging tables and private call booths.",
            "Fast-pass QR code badge check-in kiosks to eliminate registration queues.",
            "Curated executive swag box containing high-utility tech accessories and sustainable notebook.",
        ],
    ),
    EventType.BIRTHDAY: (
        [
            "Interactive taco and slider street-food bar with house-made salsas and toppings.",
            "Showstopper custom celebration cake with sparkler candles and dessert shooters.",
            "Bespoke cocktail and mocktail bar featuring drinks named after personal inside jokes.",
            "Late-night artisan pizza delivery in personalized celebration boxes.",
        ],
        [
            "Retro Polaroid camera guestbook with metallic markers and adhesive corners.",
            "360-degree slow-motion video booth with instant mobile delivery.",
            "Curated peak-energy DJ set building to a high-tempo midnight countdown.",
            "Custom neon photo station featuring a personalized signature quote.",
        ],
    ),
    EventType.ANNIVERSARY: (
        [
            "Four-course tasting menu inspired by the couple's favorite travel destinations.",
            "Vintage reserve wine and champagne toast in heirloom crystal flutes.",
            "Artisanal dessert trio featuring miniatures of the original wedding cake flavors.",
            "Delicate passed hors d'oeuvres during the golden-hour welcome hour.",
        ],
        [
            "Commemorative framed photo timeline highlighting cherished milestones across the years.",
            "Acoustic string duo performing the couple's original first-dance song.",
            "Surprise video greetings montage from lifelong friends unable to travel.",
            "Personalized silver keepsake favor boxes containing local confectionery.",
        ],
    ),
    EventType.DINNER_PARTY: (
        [
            "Chef-guided 5-course tasting menu with tableside plating and sauce pouring.",
            "Carefully calibrated boutique wine pairings for each course with sommelier explanations.",
            "Artisanal sourdough bread service with whipped cultured butter and smoked sea salt.",
            "After-dinner digestif cart with amaro, single-origin espresso, and dark chocolate truffles.",
        ],
        [
            "Intimate candlelit seating arrangement fostering seamless cross-table conversation.",
            "Handwritten menu cards with guest names written in calligraphy.",
            "Mellow bespoke vinyl jazz record selection playing at comfortable conversational volume.",
            "Departure gift of chef's signature spiced infused olive oil in miniature bottles.",
        ],
    ),
    EventType.BABY_SHOWER: (
        [
            "Tiered afternoon tea stands with cucumber dill sandwiches and warm currant scones.",
            "Elaborate mocktail station featuring fresh fruit purees, herbs, and sparkling cider.",
            "Custom decorated baby shower sugar cookies and mini fruit tarts.",
            "Artisanal waffle or pancake brunch bar with gourmet berry compotes.",
        ],
        [
            "'Wishes for Baby' advice card station with a keepsake wooden memory box.",
            "Baby photo guessing wall featuring childhood photos of the parents-to-be.",
            "Comfortable plush sweetheart seating area for the guest of honor.",
            "Botanical bath salt and wildflower seed packet favors for attending guests.",
        ],
    ),
    EventType.GALA: (
        [
            "Grand multi-course banquet dinner featuring seasonal filet and sustainably caught sea bass.",
            "Endless champagne reception upon red carpet arrival.",
            "Passed caviar blinis and artisan amuse-bouche during the opening silent auction.",
            "Midnight gourmet dessert buffet with artisan macaron towers and cordials.",
        ],
        [
            "Charismatic professional auctioneer conducting high-energy live bidding for charity.",
            "Live 8-piece big band providing soaring accompaniment throughout the evening.",
            "Step-and-repeat media photo wall with professional photographer and branded lighting.",
            "Exclusive VIP gift bags containing luxury curated goods from community sponsors.",
        ],
    ),
}

DEFAULT_IDEAS = (
    [
        "Seasonal food stations featuring locally sourced provisions.",
        "Signature welcome cocktail and mocktail options.",
        "Curated dessert station with varied textures and flavors.",
    ],
    [
        "Interactive guestbook and photo memory station.",
        "Live musical accompaniment during arrival and dinner.",
        "Personalized departure gifts reflecting the event concept.",
    ],
)


def generate_tailored_sample_plan(request: EventPlanRequest) -> EventPlanResponse:
    """
    Generate an intelligent, highly contextual celebration plan based on input parameters.
    
    Guarantees exact decimal budget allocations matching the user request and generates
    customized themes, timelines, checklists, venues, and vendor criteria tailored specifically
    to the requested event type, budget, guest count, currency, and special requirements.
    
    Explicitly labeled with is_sample=True so it is never misrepresented as a live AI completion.
    """
    event_type = request.event_type
    target_budget = request.budget.quantize(Decimal("0.01"))
    currency = request.currency.upper()
    guest_count = request.guest_count
    date_str = request.event_date.strftime("%B %d, %Y") if request.event_date else None
    location_str = request.location.strip() if request.location and request.location.strip() else "your chosen area"

    # 1. Theme and Concept Selection
    if request.theme_preferences and request.theme_preferences.strip():
        recommended_theme = request.theme_preferences.strip()
    else:
        theme_map = {
            EventType.WEDDING: "Ethereal Botanical Elegance (Eucalyptus, Champagne Gold & Warm Linen)",
            EventType.BIRTHDAY: "Playful Milestone Celebration (Seasonal Colors, Interactive Details & a Guest-of-Honor Moment)",
            EventType.CORPORATE: "Contemporary Innovation (Slate Grey, Forest Green & Minimalist Wood)",
            EventType.ANNIVERSARY: "Timeless Romance (Deep Burgundy, Warm Candlelight & Gold Filigree)",
            EventType.DINNER_PARTY: "Artisanal Tuscan Table (Terracotta, Olive Foliage & Linen Napkins)",
            EventType.BABY_SHOWER: "Soft Sunlit Meadow (Wildflower Pastels, Oat Milk & Rattan Accents)",
            EventType.GALA: "Black Tie Noir & Luminescence (Onyx, Crystal Cascades & Warm Amber)",
            EventType.OTHER: "Curated Celebration Harmony (Sage, Ivory & Warm Oak)",
        }
        recommended_theme = theme_map.get(event_type, "Modern Elegant Minimalist")
        style = request.style_preferences or request.color_palette or request.atmosphere_preferences
        if style:
            recommended_theme = f"{style.strip()} — {recommended_theme}"

    # 2. Dynamic Event Narrative Summary incorporating user prompt and details
    prompt_narrative = f" Inspired by vision: '{request.prompt.strip()[:100]}...'" if request.prompt and request.prompt.strip() else ""
    event_context = " " + " ".join(
        value
        for value in (
            f"on {date_str}" if date_str else "",
            f"in {request.location.strip()}" if request.location and request.location.strip() else "",
        )
        if value
    )
    event_summary = (
        f"A bespoke {event_type.value.replace('_', ' ')} celebration designed for {guest_count} guests "
        f"{event_context.strip()}. Financial allocations calibrated to {currency} {target_budget:,.2f}. "
        f"Emphasizes curated hospitality, practical milestone pacing, and realistic operational checklists.{prompt_narrative}"
    )

    # 3. Budget Breakdown with exact Decimal rounding
    budget_template = EVENT_BUDGET_TEMPLATES.get(event_type, DEFAULT_BUDGET_TEMPLATE)
    budget_items: List[PlanBudgetItem] = []
    accumulated_amount = Decimal("0.00")

    for idx, (cat, name, pct, note) in enumerate(budget_template):
        if idx == len(budget_template) - 1:
            # Final item absorbs rounding difference to guarantee exact sum
            est_amount = max(Decimal("0.00"), target_budget - accumulated_amount)
        else:
            est_amount = (target_budget * Decimal(str(pct / 100.0))).quantize(Decimal("0.01"))
            accumulated_amount += est_amount

        actual_pct = round(float(est_amount / target_budget * 100), 1) if target_budget > 0 else pct
        budget_items.append(
            PlanBudgetItem(
                category=cat,
                item_name=name,
                estimated_amount=est_amount,
                percentage_of_budget=actual_pct,
                notes=note,
            )
        )

    # 4. Preparation Timeline (Tailored by Event Type)
    timeline_data = EVENT_TIMELINE_TEMPLATES.get(event_type, DEFAULT_TIMELINE_TEMPLATE)
    timeline_phases = [
        PlanTimelinePhase(
            phase_name=phase_name,
            timeframe=timeframe,
            milestones=[m.replace("{location_str}", location_str).replace("{guest_count}", str(guest_count)) for m in milestones],
        )
        for phase_name, timeframe, milestones in timeline_data
    ]

    # 5. Prioritized Task Checklist (Tailored by Event Type)
    task_data = EVENT_TASK_TEMPLATES.get(event_type, DEFAULT_TASK_TEMPLATE)
    task_checklist = [
        PlanTaskItem(
            title=title.replace("{location_str}", location_str).replace("{guest_count}", str(guest_count)),
            priority=priority,
            category=category,
            deadline_hint=deadline,
        )
        for title, priority, category, deadline in task_data
    ]

    # 6. Venue Suggestions (Tailored by Event Type)
    venue_data = EVENT_VENUE_TEMPLATES.get(event_type, DEFAULT_VENUE_TEMPLATE)
    venue_suggestions = [
        PlanVenueSuggestion(
            name=name.replace("{location_str}", location_str),
            venue_type=v_type,
            suitability_notes=notes.replace("{location_str}", location_str).replace("{guest_count}", str(guest_count)),
            estimated_cost_tier=tier,
        )
        for name, v_type, notes, tier in venue_data
    ]

    # 7. Vendor Recommendations (Tailored by Event Type)
    vendor_data = EVENT_VENDOR_TEMPLATES.get(event_type, DEFAULT_VENDOR_TEMPLATE)
    vendor_recommendations = [
        PlanVendorRecommendation(
            category=category,
            service_description=desc.replace("{guest_count}", str(guest_count)),
            estimated_cost=(target_budget * Decimal(str(cost_pct))).quantize(Decimal("0.01")),
            selection_tips=tips,
        )
        for category, desc, cost_pct, tips in vendor_data
    ]

    # 8. Food, Decor, and Guest Experience Ideas
    ideas_pair = EVENT_IDEAS_TEMPLATES.get(event_type, DEFAULT_IDEAS)
    food_and_decor_ideas = list(ideas_pair[0])
    guest_experience_ideas = list(ideas_pair[1])

    # 9. Assumptions and Special Constraints
    assumptions = [
        f"Event plan engineered for {guest_count} attendees.",
        f"All monetary figures are in {currency} and represent curated planning estimates, not binding quotes.",
    ]
    if date_str:
        assumptions.append(f"Planned for {date_str}.")
    if request.location and request.location.strip():
        assumptions.append(f"Location preference: {request.location.strip()}.")
    if request.special_requirements or request.additional_requirements:
        spec_text = (request.special_requirements or request.additional_requirements).strip()
        assumptions.append(f"Special requirements accommodated: {spec_text[:120]}")
    if request.venue_preferences:
        assumptions.append(f"Venue preferences considered: {request.venue_preferences[:120]}")
    if request.catering_preferences:
        assumptions.append(f"Catering preferences considered: {request.catering_preferences[:120]}")

    return EventPlanResponse(
        event_summary=event_summary,
        recommended_theme=recommended_theme,
        event_name=request.event_name,
        event_type=event_type,
        guest_count=guest_count,
        event_date=request.event_date,
        location=request.location,
        total_estimated_budget=target_budget,
        currency=currency,
        budget_breakdown=budget_items,
        preparation_timeline=timeline_phases,
        task_checklist=task_checklist,
        venue_suggestions=venue_suggestions,
        vendor_recommendations=vendor_recommendations,
        food_and_decoration_ideas=food_and_decor_ideas,
        guest_experience_ideas=guest_experience_ideas,
        assumptions=assumptions,
        disclaimer="Curated blueprint generated via Planova's offline celebration rules engine. Estimates are indicative guidelines, not binding vendor quotes.",
        model_used="Planova Curated Rules Engine (Offline Mode)",
        is_sample=True,
        generation_status="offline",
        notice="Live AI is temporarily unavailable. Planova generated a personalized plan using offline mode.",
        generated_at=datetime.now(timezone.utc),
    )
