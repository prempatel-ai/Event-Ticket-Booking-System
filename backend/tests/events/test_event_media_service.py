"""Unit and database tests for EventImageService and LineupService."""

import ast
import inspect

import pytest

from apps.common.exceptions import (
    DomainValidationError,
    EventImageNotFound,
    EventNotFound,
    EventPerformerNotFound,
)
from apps.events.constants import MAX_IMAGE_BYTES, PerformerRole
from apps.events.models import EventImage, EventPerformer
from apps.events.services import (
    EventImageService,
    LineupService,
    get_event_image_service,
    get_lineup_service,
    media_service,
)
from tests.factories import (
    TINY_JPEG,
    TINY_PNG,
    TINY_WEBP,
    make_event,
    make_event_image,
    make_performer,
)


def test_media_service_module_has_no_drf_imports() -> None:
    """apps/events/services/media_service.py must not import rest_framework."""
    tree = ast.parse(inspect.getsource(media_service))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "rest_framework" not in imported_roots


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("raw_bytes", "expected_ct"),
    [(TINY_PNG, "image/png"), (TINY_JPEG, "image/jpeg"), (TINY_WEBP, "image/webp")],
)
def test_add_image_stores_first_image_as_cover_and_detects_type(
    raw_bytes: bytes, expected_ct: str
) -> None:
    """First uploaded image becomes cover with detected MIME type and byte count."""
    event = make_event(code="SVC-IMG1")
    image = EventImageService().add_image(event.id, data=raw_bytes, filename="hero.bin")
    assert image.is_cover is True
    assert image.content_type == expected_ct
    assert image.size_bytes == len(raw_bytes)
    assert image.sort_order == 0
    assert bytes(image.data) == raw_bytes


@pytest.mark.django_db
def test_add_image_subsequent_images_not_cover_and_enforce_max_6() -> None:
    """Images 2..6 are non-cover in ascending order and a 7th raises DomainValidationError."""
    event = make_event(code="SVC-IMG6")
    svc = EventImageService()
    created = [svc.add_image(event.id, data=TINY_PNG) for _ in range(6)]
    assert [img.is_cover for img in created] == [True, False, False, False, False, False]
    assert [img.sort_order for img in created] == [0, 1, 2, 3, 4, 5]

    with pytest.raises(DomainValidationError) as exc_info:
        svc.add_image(event.id, data=TINY_JPEG)
    assert "image" in exc_info.value.fields
    assert EventImage.objects.filter(event=event).count() == 6


@pytest.mark.django_db
@pytest.mark.parametrize(
    "bad_bytes",
    [b"", b"plain text not an image", TINY_PNG + b"\x00" * MAX_IMAGE_BYTES],
)
def test_add_image_rejects_empty_invalid_format_or_oversized_bytes(bad_bytes: bytes) -> None:
    """Empty, unrecognized, and >5 MB payloads raise DomainValidationError."""
    event = make_event(code="SVC-BADIMG")
    with pytest.raises(DomainValidationError) as exc_info:
        EventImageService().add_image(event.id, data=bad_bytes)
    assert "image" in exc_info.value.fields
    assert EventImage.objects.filter(event=event).count() == 0


@pytest.mark.django_db
@pytest.mark.parametrize("bad_event_id", [999_999_999, 10**25])
def test_add_image_missing_or_huge_event_raises_event_not_found(bad_event_id: int) -> None:
    """Missing or oversized event IDs raise EventNotFound."""
    with pytest.raises(EventNotFound):
        EventImageService().add_image(bad_event_id, data=TINY_PNG)


@pytest.mark.django_db
def test_set_cover_switches_cover_atomically_and_handles_idempotency() -> None:
    """set_cover clears the previous cover and sets the requested image as cover."""
    event = make_event(code="SVC-COV")
    svc = EventImageService()
    first = svc.add_image(event.id, data=TINY_PNG)
    second = svc.add_image(event.id, data=TINY_JPEG)

    promoted = svc.set_cover(event.id, second.id)
    assert promoted.is_cover is True
    first.refresh_from_db()
    assert first.is_cover is False

    again = svc.set_cover(event.id, second.id)
    assert again.is_cover is True
    assert EventImage.objects.filter(event=event, is_cover=True).count() == 1


@pytest.mark.django_db
def test_set_cover_missing_event_or_foreign_image_raises_not_found() -> None:
    """set_cover enforces both event existence and image ownership."""
    e1 = make_event(code="COV-E1")
    e2 = make_event(code="COV-E2")
    foreign = make_event_image(event=e2, is_cover=True)
    svc = EventImageService()

    with pytest.raises(EventNotFound):
        svc.set_cover(999_999_999, foreign.id)
    with pytest.raises(EventImageNotFound):
        svc.set_cover(e1.id, foreign.id)
    with pytest.raises(EventImageNotFound):
        svc.set_cover(e1.id, 10**25)


@pytest.mark.django_db
def test_delete_cover_image_promotes_next_image_and_non_cover_preserves_cover() -> None:
    """Deleting cover promotes the next image; deleting non-cover keeps cover."""
    event = make_event(code="SVC-DELIMG")
    svc = EventImageService()
    first = svc.add_image(event.id, data=TINY_PNG)
    second = svc.add_image(event.id, data=TINY_JPEG)
    third = svc.add_image(event.id, data=TINY_WEBP)

    svc.delete_image(event.id, third.id)
    first.refresh_from_db()
    assert first.is_cover is True

    svc.delete_image(event.id, first.id)
    second.refresh_from_db()
    assert second.is_cover is True

    svc.delete_image(event.id, second.id)
    assert EventImage.objects.filter(event=event).count() == 0


@pytest.mark.django_db
def test_delete_image_missing_event_or_image_raises_not_found() -> None:
    """delete_image raises EventNotFound or EventImageNotFound on bad IDs."""
    event = make_event(code="DEL-MISS")
    with pytest.raises(EventNotFound):
        EventImageService().delete_image(10**25, 1)
    with pytest.raises(EventImageNotFound):
        EventImageService().delete_image(event.id, 999_999)


@pytest.mark.django_db
def test_add_performer_with_and_without_photo() -> None:
    """LineupService.add_performer persists trimmed performer details and optional photo."""
    event = make_event(code="SVC-LIN")
    svc = LineupService()
    p1 = svc.add_performer(
        event.id,
        name="  Rohan Joshi  ",
        role=PerformerRole.HEADLINER,
        short_description="  Observational comic.  ",
        photo_bytes=TINY_JPEG,
    )
    p2 = svc.add_performer(
        event.id,
        name="Anubhav Singh",
        role=PerformerRole.OPENING_ACT,
        short_description="",
        photo_bytes=None,
    )
    assert p1.name == "Rohan Joshi"
    assert p1.short_description == "Observational comic."
    assert p1.photo_content_type == "image/jpeg"
    assert p1.sort_order == 0
    assert p2.photo_data is None
    assert p2.sort_order == 1


@pytest.mark.django_db
def test_add_performer_validates_name_role_photo_and_event() -> None:
    """LineupService rejects missing event, blank name, bad role, and invalid photo."""
    event = make_event(code="SVC-LINVAL")
    svc = LineupService()
    with pytest.raises(EventNotFound):
        svc.add_performer(999_999_999, name="A", role=PerformerRole.HOST)
    with pytest.raises(DomainValidationError) as blank_err:
        svc.add_performer(event.id, name="   ", role=PerformerRole.HOST)
    assert "name" in blank_err.value.fields
    with pytest.raises(DomainValidationError) as role_err:
        svc.add_performer(event.id, name="A", role="dj")
    assert "role" in role_err.value.fields
    with pytest.raises(DomainValidationError) as photo_err:
        svc.add_performer(event.id, name="A", role=PerformerRole.HOST, photo_bytes=b"bad")
    assert "photo" in photo_err.value.fields
    with pytest.raises(DomainValidationError) as long_name_err:
        svc.add_performer(event.id, name="N" * 151, role=PerformerRole.HOST)
    assert "name" in long_name_err.value.fields
    with pytest.raises(DomainValidationError) as long_desc_err:
        svc.add_performer(
            event.id, name="Valid", role=PerformerRole.HOST, short_description="D" * 161
        )
    assert "short_description" in long_desc_err.value.fields
    assert isinstance(get_event_image_service(), EventImageService)
    assert isinstance(get_lineup_service(), LineupService)


@pytest.mark.django_db
def test_update_and_delete_performer_lifecycle() -> None:
    """update_performer updates fields, keeps/replaces/clears photo, and delete removes row."""
    event = make_event(code="SVC-LINUPD")
    other = make_event(code="SVC-LINOTH")
    perf = make_performer(event=event, name="Initial", photo_bytes=TINY_PNG)
    svc = LineupService()

    kept = svc.update_performer(
        event.id,
        perf.id,
        name="Updated Name",
        role=PerformerRole.GUEST,
        short_description="New bio",
    )
    assert kept.name == "Updated Name"
    assert bytes(kept.photo_data) == TINY_PNG

    replaced = svc.update_performer(
        event.id,
        perf.id,
        name="Updated Name",
        role=PerformerRole.GUEST,
        short_description="New bio",
        photo_bytes=TINY_WEBP,
    )
    assert replaced.photo_content_type == "image/webp"

    cleared = svc.update_performer(
        event.id,
        perf.id,
        name="Updated Name",
        role=PerformerRole.GUEST,
        short_description="New bio",
        remove_photo=True,
    )
    assert cleared.photo_data is None
    assert cleared.photo_content_type == ""
    assert cleared.photo_size_bytes is None

    with pytest.raises(EventNotFound):
        svc.update_performer(999_999, perf.id, name="X", role=PerformerRole.HOST)
    with pytest.raises(EventPerformerNotFound):
        svc.update_performer(other.id, perf.id, name="X", role=PerformerRole.HOST)
    with pytest.raises(EventNotFound):
        svc.delete_performer(10**25, perf.id)
    with pytest.raises(EventPerformerNotFound):
        svc.delete_performer(other.id, perf.id)
    with pytest.raises(EventPerformerNotFound):
        svc.delete_performer(event.id, 10**25)

    svc.delete_performer(event.id, perf.id)
    assert EventPerformer.objects.filter(pk=perf.id).count() == 0
