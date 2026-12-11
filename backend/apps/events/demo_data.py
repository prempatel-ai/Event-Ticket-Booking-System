"""Curated demo events dataset used by the idempotent seed_demo_events command."""

from dataclasses import dataclass
from decimal import Decimal

from apps.events.constants import Category


@dataclass(frozen=True)
class DemoEvent:
    """Definition of one realistic demo event relative to the active clock."""

    code: str
    name: str
    venue: str
    category: str
    day_offset: int
    hour: int
    minute: int
    price: Decimal
    seats: int


DEMO_EVENTS: tuple[DemoEvent, ...] = (
    DemoEvent(
        code="DEMO-CON-001",
        name="Neon Harbour Live",
        venue="Riverside Arena",
        category=Category.CONCERT,
        day_offset=14,
        hour=19,
        minute=30,
        price=Decimal("59.00"),
        seats=220,
    ),
    DemoEvent(
        code="DEMO-CON-002",
        name="Acoustic Evenings Open Air",
        venue="Lakeside Amphitheatre",
        category=Category.CONCERT,
        day_offset=21,
        hour=18,
        minute=0,
        price=Decimal("35.00"),
        seats=150,
    ),
    DemoEvent(
        code="DEMO-CON-003",
        name="Midnight Jazz Collective",
        venue="The Blue Room",
        category=Category.CONCERT,
        day_offset=10,
        hour=20,
        minute=0,
        price=Decimal("45.00"),
        seats=0,
    ),
    DemoEvent(
        code="DEMO-CNF-001",
        name="Cloud Native Summit",
        venue="Convention Centre Hall A",
        category=Category.CONFERENCE,
        day_offset=45,
        hour=9,
        minute=0,
        price=Decimal("129.00"),
        seats=400,
    ),
    DemoEvent(
        code="DEMO-CNF-002",
        name="Product Design Forum",
        venue="Innovation Hub Auditorium",
        category=Category.CONFERENCE,
        day_offset=30,
        hour=9,
        minute=30,
        price=Decimal("89.00"),
        seats=120,
    ),
    DemoEvent(
        code="DEMO-CNF-003",
        name="Open Source Day",
        venue="Community Tech Campus",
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
        venue="Central Park Track",
        category=Category.SPORTS,
        day_offset=35,
        hour=6,
        minute=0,
        price=Decimal("25.00"),
        seats=500,
    ),
    DemoEvent(
        code="DEMO-SPT-002",
        name="Inter-College Basketball Final",
        venue="Sports Complex Court 1",
        category=Category.SPORTS,
        day_offset=12,
        hour=17,
        minute=0,
        price=Decimal("15.00"),
        seats=6,
    ),
    DemoEvent(
        code="DEMO-SPT-003",
        name="Weekend Cricket League Final",
        venue="Greenfield Ground",
        category=Category.SPORTS,
        day_offset=18,
        hour=9,
        minute=0,
        price=Decimal("20.00"),
        seats=350,
    ),
    DemoEvent(
        code="DEMO-THR-001",
        name="The Last Lantern",
        venue="Grand Playhouse",
        category=Category.THEATRE,
        day_offset=16,
        hour=19,
        minute=0,
        price=Decimal("40.00"),
        seats=180,
    ),
    DemoEvent(
        code="DEMO-THR-002",
        name="Comedy Night Open Mic",
        venue="Corner Stage",
        category=Category.THEATRE,
        day_offset=8,
        hour=20,
        minute=30,
        price=Decimal("18.00"),
        seats=60,
    ),
    DemoEvent(
        code="DEMO-THR-003",
        name="Shakespeare in the Park",
        venue="Botanic Garden Lawn",
        category=Category.THEATRE,
        day_offset=-2,
        hour=18,
        minute=0,
        price=Decimal("30.00"),
        seats=200,
    ),
)
