"""Concurrency tests proving max-6 image cap and single-cover invariants on PostgreSQL."""

import pytest

from apps.events.models import EventImage
from apps.events.services import EventImageService
from tests.concurrency.helpers import assert_no_unexpected, run_in_parallel
from tests.factories import TINY_JPEG, TINY_PNG, TINY_WEBP, make_event


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_12_parallel_image_uploads_allow_at_most_6_and_exactly_one_cover() -> None:
    """12 concurrent uploads to one event allow 6, reject 6, and leave 1 cover image."""
    event = make_event(code="CONC-IMG6")
    svc = EventImageService()

    outcomes = run_in_parallel([lambda: svc.add_image(event.id, data=TINY_PNG) for _ in range(12)])
    assert_no_unexpected(outcomes)

    succeeded = [o for o in outcomes if o.ok]
    rejected = [o for o in outcomes if not o.ok]
    assert len(succeeded) == 6
    assert len(rejected) == 6
    assert all(o.code == "validation_error" for o in rejected)

    images = EventImage.objects.filter(event=event)
    assert images.count() == 6
    assert images.filter(is_cover=True).count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_set_cover_calls_always_leave_exactly_one_cover() -> None:
    """12 concurrent set_cover calls across 3 images never leave 0 or 2 covers."""
    event = make_event(code="CONC-COV")
    svc = EventImageService()
    imgs = [
        svc.add_image(event.id, data=TINY_PNG),
        svc.add_image(event.id, data=TINY_JPEG),
        svc.add_image(event.id, data=TINY_WEBP),
    ]

    outcomes = run_in_parallel(
        [lambda i=i: svc.set_cover(event.id, imgs[i % 3].id) for i in range(12)]
    )
    assert_no_unexpected(outcomes)
    assert all(o.ok for o in outcomes)
    assert EventImage.objects.filter(event=event, is_cover=True).count() == 1
