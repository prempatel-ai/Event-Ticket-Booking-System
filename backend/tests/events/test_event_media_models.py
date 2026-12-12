"""Model, DB constraint, and pure image-byte validation tests for EventImage and EventPerformer."""

import pytest
from django.db import IntegrityError, transaction

from apps.events.constants import MAX_EVENT_IMAGES, MAX_IMAGE_BYTES, PerformerRole
from apps.events.models import Event, EventImage, EventPerformer
from apps.events.rules import detect_image_content_type
from tests.factories import (
    TINY_JPEG,
    TINY_PNG,
    TINY_WEBP,
    make_event,
    make_event_image,
    make_performer,
)


def test_detect_image_content_type_accepts_jpeg_png_webp_and_rejects_others() -> None:
    """Pure rule identifies JPEG, PNG, and WebP magic bytes and rejects non-images."""
    assert detect_image_content_type(TINY_JPEG) == "image/jpeg"
    assert detect_image_content_type(TINY_PNG) == "image/png"
    assert detect_image_content_type(TINY_WEBP) == "image/webp"
    assert detect_image_content_type(b"") is None
    assert detect_image_content_type(b"<html>not an image</html>") is None
    assert detect_image_content_type(b"RIFF1234AVI ") is None


def test_media_constants_match_design_limits() -> None:
    """Design limits enforce max 6 images and 5 MB per image."""
    assert MAX_EVENT_IMAGES == 6
    assert MAX_IMAGE_BYTES == 5 * 1024 * 1024


@pytest.mark.django_db
def test_event_image_persists_bytes_and_orders_by_sort_order_then_id() -> None:
    """EventImage stores binary bytes in Postgres and orders by sort_order, id."""
    event = make_event(code="IMG-ORD")
    second = make_event_image(event=event, sort_order=2, is_cover=False)
    first = make_event_image(event=event, sort_order=1, is_cover=True)
    listed = list(event.images.all())
    assert [img.id for img in listed] == [first.id, second.id]
    assert bytes(first.data) == TINY_PNG


@pytest.mark.django_db
def test_db_rejects_two_cover_images_for_same_event() -> None:
    """Partial unique constraint prevents two is_cover=True rows on the same event."""
    event = make_event(code="COV-UNIQ")
    make_event_image(event=event, is_cover=True, sort_order=0)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventImage.objects.create(
                event=event,
                data=TINY_JPEG,
                content_type="image/jpeg",
                size_bytes=len(TINY_JPEG),
                is_cover=True,
                sort_order=1,
            )


@pytest.mark.django_db
def test_db_allows_multiple_non_cover_images_and_one_cover_per_event() -> None:
    """Multiple is_cover=False images and independent event covers are allowed."""
    e1 = make_event(code="COV-E1")
    e2 = make_event(code="COV-E2")
    make_event_image(event=e1, is_cover=True, sort_order=0)
    make_event_image(event=e1, is_cover=False, sort_order=1)
    make_event_image(event=e1, is_cover=False, sort_order=2)
    make_event_image(event=e2, is_cover=True, sort_order=0)
    assert e1.images.count() == 3
    assert e2.images.count() == 1


@pytest.mark.django_db
def test_db_rejects_invalid_image_content_type_and_size_bounds() -> None:
    """DB CHECK constraints reject unsupported MIME types, 0 bytes, and >5 MB sizes."""
    event = make_event(code="IMG-CHK")
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventImage.objects.create(
                event=event,
                data=b"gif",
                content_type="image/gif",
                size_bytes=3,
            )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventImage.objects.create(
                event=event,
                data=b"",
                content_type="image/png",
                size_bytes=0,
            )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventImage.objects.create(
                event=event,
                data=TINY_PNG,
                content_type="image/png",
                size_bytes=MAX_IMAGE_BYTES + 1,
            )


@pytest.mark.django_db
def test_event_performer_persists_with_and_without_photo() -> None:
    """EventPerformer supports optional photo bytes and orders by sort_order, id."""
    event = make_event(code="LIN-1")
    p2 = make_performer(
        event=event,
        name="Anubhav Singh",
        role=PerformerRole.OPENING_ACT,
        short_description="Crowd-work specialist.",
        photo_bytes=None,
        sort_order=1,
    )
    p1 = make_performer(
        event=event,
        name="Rohan Joshi",
        role=PerformerRole.HEADLINER,
        short_description="Observational comic.",
        photo_bytes=TINY_JPEG,
        sort_order=0,
    )
    assert [p.id for p in event.lineup.all()] == [p1.id, p2.id]
    assert bytes(p1.photo_data) == TINY_JPEG
    assert p2.photo_data is None


@pytest.mark.django_db
def test_db_rejects_blank_performer_name_and_inconsistent_photo_columns() -> None:
    """DB CHECK rejects empty performer name and partial photo metadata."""
    event = make_event(code="LIN-CHK")
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventPerformer.objects.create(
                event=event,
                name="",
                role=PerformerRole.HEADLINER,
            )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            EventPerformer.objects.create(
                event=event,
                name="Partial Photo",
                role=PerformerRole.HEADLINER,
                photo_data=TINY_PNG,
                photo_content_type="",
                photo_size_bytes=None,
            )


@pytest.mark.django_db
def test_deleting_unbooked_event_cascades_images_and_lineup() -> None:
    """Deleting an unbooked event removes its EventImage and EventPerformer rows."""
    event = make_event(code="DEL-MED")
    make_event_image(event=event, is_cover=True)
    make_performer(event=event, name="Solo Act", photo_bytes=TINY_PNG)
    Event.objects.filter(pk=event.pk).delete()
    assert EventImage.objects.count() == 0
    assert EventPerformer.objects.count() == 0
