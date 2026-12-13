"""Curated demo events dataset used by the idempotent seed_demo_events command."""

from dataclasses import dataclass
from decimal import Decimal

from apps.events.constants import Category, PerformerRole


@dataclass(frozen=True)
class DemoLineupMember:
    """Definition of one lineup performer on a seeded demo event."""

    name: str
    role: str = PerformerRole.PERFORMER
    short_description: str = ""


@dataclass(frozen=True)
class DemoEvent:
    """Definition of one realistic demo event relative to the active clock."""

    code: str
    name: str
    description: str
    venue: str
    street_address: str
    city: str
    state: str
    category: str
    day_offset: int
    hour: int
    minute: int
    price: Decimal
    seats: int
    lineup: tuple[DemoLineupMember, ...] = ()


DEMO_EVENTS: tuple[DemoEvent, ...] = (
    DemoEvent(
        code="DEMO-CON-001",
        name="Neon Harbour Live",
        description=(
            "An outdoor indie-pop and synthwave concert featuring three live bands "
            "along the waterfront promenade with full stage lighting."
        ),
        venue="Riverside Arena",
        street_address="14 Marine Drive",
        city="Mumbai",
        state="Maharashtra",
        category=Category.CONCERT,
        day_offset=14,
        hour=19,
        minute=30,
        price=Decimal("899.00"),
        seats=220,
        lineup=(
            DemoLineupMember(
                "The Harbour Project", PerformerRole.HEADLINER, "Indie-pop synth quartet."
            ),
            DemoLineupMember("Kavya Nair", PerformerRole.OPENING_ACT, "Ambient electronic set."),
        ),
    ),
    DemoEvent(
        code="DEMO-CON-002",
        name="Acoustic Evenings Open Air",
        description=(
            "Unplugged folk and acoustic sets performed under the stars with intimate "
            "garden seating and warm ambient sound."
        ),
        venue="Lakeside Amphitheatre",
        street_address="27 Necklace Road",
        city="Hyderabad",
        state="Telangana",
        category=Category.CONCERT,
        day_offset=21,
        hour=18,
        minute=0,
        price=Decimal("549.00"),
        seats=150,
        lineup=(
            DemoLineupMember(
                "Aarav Mehta", PerformerRole.HEADLINER, "Acoustic fingerstyle and vocals."
            ),
            DemoLineupMember(
                "Sana Qureshi", PerformerRole.HOST, "Evening storytelling & introductions."
            ),
        ),
    ),
    DemoEvent(
        code="DEMO-CON-003",
        name="Midnight Jazz Collective",
        description=(
            "Late-evening quartet session blending classic swing standards and modern "
            "brass improvisations in an intimate club room."
        ),
        venue="The Blue Room",
        street_address="91 Park Street",
        city="Kolkata",
        state="West Bengal",
        category=Category.CONCERT,
        day_offset=10,
        hour=20,
        minute=0,
        price=Decimal("699.00"),
        seats=0,
        lineup=(
            DemoLineupMember(
                "Devansh Quartet", PerformerRole.HEADLINER, "Tenor sax and upright bass."
            ),
        ),
    ),
    DemoEvent(
        code="DEMO-CNF-001",
        name="Cloud Native Summit",
        description=(
            "Full-day engineering conference covering distributed systems, containers, "
            "observability, and practical platform reliability case studies."
        ),
        venue="Convention Centre Hall A",
        street_address="102 Whitefield Main Road",
        city="Bengaluru",
        state="Karnataka",
        category=Category.CONFERENCE,
        day_offset=45,
        hour=9,
        minute=0,
        price=Decimal("1999.00"),
        seats=400,
        lineup=(
            DemoLineupMember(
                "Dr. Meera Iyer", PerformerRole.SPEAKER, "Keynote: Resilient Postgres at scale."
            ),
            DemoLineupMember(
                "Rohan Kulkarni", PerformerRole.SPEAKER, "Zero-downtime container rollouts."
            ),
        ),
    ),
    DemoEvent(
        code="DEMO-CNF-002",
        name="Product Design Forum",
        description=(
            "Practitioner talks and hands-on critiques exploring design systems, "
            "accessibility workflows, and user research methods."
        ),
        venue="Innovation Hub Auditorium",
        street_address="18 Senapati Bapat Road",
        city="Pune",
        state="Maharashtra",
        category=Category.CONFERENCE,
        day_offset=30,
        hour=9,
        minute=30,
        price=Decimal("1299.00"),
        seats=120,
    ),
    DemoEvent(
        code="DEMO-CNF-003",
        name="Open Source Day",
        description=(
            "Community-led sessions, lightning talks, and maintainer sprints welcoming "
            "first-time contributors and seasoned developers alike."
        ),
        venue="Community Tech Campus",
        street_address="55 Tidel Park Road",
        city="Chennai",
        state="Tamil Nadu",
        category=Category.CONFERENCE,
        day_offset=28,
        hour=10,
        minute=0,
        price=Decimal("0.00"),
        seats=300,
    ),
    DemoEvent(
        code="DEMO-SPT-001",
        name="City Marathon 10K",
        description=(
            "Timed morning 10K road run through tree-lined boulevards with hydration "
            "stations, pace groups, and finisher medals."
        ),
        venue="Central Park Track",
        street_address="31 Janpath Marg",
        city="Delhi",
        state="Delhi",
        category=Category.SPORTS,
        day_offset=35,
        hour=6,
        minute=0,
        price=Decimal("499.00"),
        seats=500,
    ),
    DemoEvent(
        code="DEMO-SPT-002",
        name="Inter-College Basketball Final",
        description=(
            "Championship showdown between the top collegiate squads competing for the "
            "annual regional trophy on center court."
        ),
        venue="Sports Complex Court 1",
        street_address="64 Sardar Patel Stadium Road",
        city="Ahmedabad",
        state="Gujarat",
        category=Category.SPORTS,
        day_offset=12,
        hour=17,
        minute=0,
        price=Decimal("299.00"),
        seats=6,
    ),
    DemoEvent(
        code="DEMO-SPT-003",
        name="Weekend Cricket League Final",
        description=(
            "Twenty-over floodlit finale featuring the season's highest-scoring clubs "
            "with commentary and family pavilion seating."
        ),
        venue="Greenfield Ground",
        street_address="77 Jubilee Hills Road",
        city="Hyderabad",
        state="Telangana",
        category=Category.SPORTS,
        day_offset=18,
        hour=9,
        minute=0,
        price=Decimal("399.00"),
        seats=350,
    ),
    DemoEvent(
        code="DEMO-THR-001",
        name="The Last Lantern",
        description=(
            "Original two-act stage drama following a coastal lighthouse keeper and a "
            "visiting cartographer across one stormy winter."
        ),
        venue="Grand Playhouse",
        street_address="22 Chowringhee Lane",
        city="Kolkata",
        state="West Bengal",
        category=Category.THEATRE,
        day_offset=16,
        hour=19,
        minute=0,
        price=Decimal("649.00"),
        seats=180,
        lineup=(
            DemoLineupMember("Ananya Sen", PerformerRole.HEADLINER, "Lead actor."),
            DemoLineupMember(
                "Vikram Bose", PerformerRole.GUEST, "Playwright Q&A after the curtain."
            ),
        ),
    ),
    DemoEvent(
        code="DEMO-THR-002",
        name="Monologue Matinee Showcase",
        description=(
            "Curated afternoon of solo dramatic performances and contemporary stage "
            "writing presented by local repertory actors."
        ),
        venue="Corner Stage",
        street_address="19 Cathedral Road",
        city="Chennai",
        state="Tamil Nadu",
        category=Category.THEATRE,
        day_offset=8,
        hour=20,
        minute=30,
        price=Decimal("349.00"),
        seats=60,
    ),
    DemoEvent(
        code="DEMO-THR-003",
        name="Shakespeare in the Park",
        description=(
            "Open-air evening ensemble staging of classic comedy with period costumes, "
            "live acoustic accompaniment, and lawn seating."
        ),
        venue="Botanic Garden Lawn",
        street_address="5 Lodhi Estate Road",
        city="Delhi",
        state="Delhi",
        category=Category.THEATRE,
        day_offset=-2,
        hour=18,
        minute=0,
        price=Decimal("499.00"),
        seats=200,
    ),
    DemoEvent(
        code="DEMO-CMD-001",
        name="Laugh Riot Live",
        description=(
            "An evening of live stand-up from three of the city's sharpest comics. "
            "Doors open at 7:00 PM. Ages 16 and above."
        ),
        venue="Comedy Cellar Hall",
        street_address="12 MG Road",
        city="Pune",
        state="Maharashtra",
        category=Category.COMEDY,
        day_offset=20,
        hour=14,
        minute=30,
        price=Decimal("899.00"),
        seats=250,
        lineup=(
            DemoLineupMember("Rohan Joshi", PerformerRole.HEADLINER, "Closing 45-minute special."),
            DemoLineupMember("Neha Deshmukh", PerformerRole.HOST, "MC and crowd work."),
            DemoLineupMember("Kabir Shah", PerformerRole.OPENING_ACT, "Fresh 20-minute set."),
        ),
    ),
    DemoEvent(
        code="DEMO-CMD-002",
        name="Stand-Up Saturdays",
        description=(
            "Weekend showcase blending crisp observational sets, fresh material, and "
            "high-energy crowd work in an intimate room."
        ),
        venue="The Laugh Loft",
        street_address="45 Indiranagar Main Road",
        city="Bengaluru",
        state="Karnataka",
        category=Category.COMEDY,
        day_offset=11,
        hour=14,
        minute=0,
        price=Decimal("599.00"),
        seats=120,
    ),
    DemoEvent(
        code="DEMO-CMD-003",
        name="Roast Night Open Mic",
        description=(
            "Fast-paced open-mic comedy night featuring emerging local storytellers "
            "and surprise guest headliners every hour."
        ),
        venue="Riverfront Studio",
        street_address="8 Ashram Road",
        city="Ahmedabad",
        state="Gujarat",
        category=Category.COMEDY,
        day_offset=25,
        hour=15,
        minute=0,
        price=Decimal("399.00"),
        seats=90,
    ),
    DemoEvent(
        code="DEMO-MOV-001",
        name="Monsoon Letters Screening",
        description=(
            "4K restored indie drama premiere followed by an interactive audience Q&A "
            "with the director and cinematographer."
        ),
        venue="Regal Heritage Screen",
        street_address="41 Colaba Causeway",
        city="Mumbai",
        state="Maharashtra",
        category=Category.MOVIE,
        day_offset=15,
        hour=18,
        minute=30,
        price=Decimal("350.00"),
        seats=160,
    ),
    DemoEvent(
        code="DEMO-MOV-002",
        name="Midnight Sci-Fi Double Feature",
        description=(
            "Back-to-back big-screen projection of two classic space odysseys with "
            "surround sound and intermission trivia."
        ),
        venue="Metro IMAX Dome",
        street_address="73 Residency Road",
        city="Bengaluru",
        state="Karnataka",
        category=Category.MOVIE,
        day_offset=23,
        hour=21,
        minute=0,
        price=Decimal("450.00"),
        seats=210,
    ),
    DemoEvent(
        code="DEMO-MOV-003",
        name="Regional Short Film Gala",
        description=(
            "Curated festival screening of six award-winning independent short films "
            "and animated stories from emerging filmmakers."
        ),
        venue="Nandan Art Cinema",
        street_address="16 Camac Street",
        city="Kolkata",
        state="West Bengal",
        category=Category.MOVIE,
        day_offset=29,
        hour=17,
        minute=30,
        price=Decimal("249.00"),
        seats=140,
    ),
)
