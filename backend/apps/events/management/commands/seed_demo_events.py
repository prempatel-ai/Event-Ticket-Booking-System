"""Management command to idempotently seed curated demo events."""

from datetime import UTC, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.common.clock import get_clock
from apps.events.demo_data import DEMO_EVENTS
from apps.events.models import Event, EventPerformer


class Command(BaseCommand):
    """Create missing demo events from DEMO_EVENTS without modifying existing ones."""

    help = "Idempotently seed 18 curated demo events relative to the active clock."

    def handle(self, *args, **options) -> None:
        """Insert missing demo events and print a created/skipped summary."""
        now_utc = get_clock().now().astimezone(UTC)
        created_count = 0
        skipped_count = 0

        with transaction.atomic():
            for item in DEMO_EVENTS:
                starts_at = (now_utc + timedelta(days=item.day_offset)).replace(
                    hour=item.hour,
                    minute=item.minute,
                    second=0,
                    microsecond=0,
                )
                event, created = Event.objects.get_or_create(
                    code=item.code,
                    defaults={
                        "name": item.name,
                        "description": item.description,
                        "venue": item.venue,
                        "street_address": item.street_address,
                        "city": item.city,
                        "state": item.state,
                        "category": item.category,
                        "starts_at": starts_at,
                        "ticket_price": item.price,
                        "seats_available": item.seats,
                    },
                )
                if created:
                    if item.lineup:
                        EventPerformer.objects.bulk_create(
                            [
                                EventPerformer(
                                    event=event,
                                    sort_order=index,
                                    name=member.name,
                                    role=member.role,
                                    short_description=member.short_description,
                                )
                                for index, member in enumerate(item.lineup)
                            ]
                        )
                    created_count += 1
                else:
                    skipped_count += 1

        self.stdout.write(f"Demo events: created {created_count}, skipped {skipped_count}")
