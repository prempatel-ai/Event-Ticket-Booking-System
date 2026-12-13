"""Add Booking.reference with backfill, NOT NULL, uniqueness, and format CHECK."""

from django.db import migrations, models

from apps.common.codes import random_code

_REFERENCE_PREFIX = "EVT-"
_REFERENCE_REGEX = r"^EVT-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$"


def backfill_booking_references(apps, schema_editor) -> None:
    """Populate unique EVT-XXXXXX references for any pre-existing booking rows."""
    Booking = apps.get_model("bookings", "Booking")
    used = set(
        Booking.objects.exclude(reference__isnull=True).values_list("reference", flat=True)
    )
    for booking in Booking.objects.filter(reference__isnull=True).order_by("id"):
        candidate = random_code(_REFERENCE_PREFIX)
        while candidate in used:
            candidate = random_code(_REFERENCE_PREFIX)
        used.add(candidate)
        booking.reference = candidate
        booking.save(update_fields=["reference"])


class Migration(migrations.Migration):
    """Add non-null unique Booking.reference with regex format constraint."""

    dependencies = [
        ("bookings", "0002_alter_booking_total_price"),
    ]

    operations = [
        migrations.AddField(
            model_name="booking",
            name="reference",
            field=models.CharField(max_length=10, null=True),
        ),
        migrations.RunPython(backfill_booking_references, reverse_code=migrations.RunPython.noop),
        migrations.AlterField(
            model_name="booking",
            name="reference",
            field=models.CharField(max_length=10),
        ),
        migrations.AddConstraint(
            model_name="booking",
            constraint=models.UniqueConstraint(
                fields=("reference",),
                name="bookings_booking_reference_uniq",
            ),
        ),
        migrations.AddConstraint(
            model_name="booking",
            constraint=models.CheckConstraint(
                condition=models.Q(("reference__regex", _REFERENCE_REGEX)),
                name="bookings_booking_reference_format",
            ),
        ),
    ]
