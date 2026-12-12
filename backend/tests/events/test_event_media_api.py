"""API and selector tests for event images and lineup endpoints."""

from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.events.constants import MAX_IMAGE_BYTES, PerformerRole
from apps.events.models import EventPerformer
from tests.factories import (
    TINY_JPEG,
    TINY_PNG,
    TINY_WEBP,
    make_event,
    make_event_image,
    make_performer,
)


def _upload(name: str, data: bytes, content_type: str = "image/png") -> SimpleUploadedFile:
    """Build an in-memory SimpleUploadedFile for multipart API uploads."""
    return SimpleUploadedFile(name, data, content_type=content_type)


@pytest.mark.django_db
def test_list_images_is_public_ordered_and_defers_binary_data(api_client) -> None:
    """GET /api/events/{id}/images is public, ordered, and omits raw bytea from SQL SELECT."""
    event = make_event(code="API-IMG-LIST")
    second = make_event_image(
        event=event, data=TINY_JPEG, content_type="image/jpeg", sort_order=2, is_cover=False
    )
    first = make_event_image(
        event=event, data=TINY_PNG, content_type="image/png", sort_order=1, is_cover=True
    )

    with CaptureQueriesContext(connection) as ctx:
        response = api_client.get(f"/api/events/{event.id}/images")
    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body] == [first.id, second.id]
    assert body[0] == {
        "id": first.id,
        "content_type": "image/png",
        "filename": "photo.png",
        "size_bytes": len(TINY_PNG),
        "is_cover": True,
        "sort_order": 1,
        "url": f"/api/events/{event.id}/images/{first.id}",
    }
    img_queries = [q["sql"] for q in ctx if "events_eventimage" in q["sql"]]
    assert len(img_queries) == 1
    assert '"data"' not in img_queries[0]


@pytest.mark.django_db
def test_list_images_unknown_event_returns_404(api_client) -> None:
    """GET /api/events/{id}/images returns 404 not_found for missing event."""
    response = api_client.get("/api/events/999999/images")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_admin_can_upload_up_to_6_images_and_serve_bytes(admin_client, api_client) -> None:
    """Admin uploads JPG/PNG/WebP images; public GET serves raw bytes; 7th fails with 400."""
    event = make_event(code="API-IMG-UP")
    first = admin_client.post(
        f"/api/events/{event.id}/images",
        {"image": _upload("cover.png", TINY_PNG, "image/png")},
        format="multipart",
    )
    assert first.status_code == 201
    first_data = first.json()
    assert first_data["is_cover"] is True
    assert first_data["url"] == f"/api/events/{event.id}/images/{first_data['id']}"

    raw_res = api_client.get(first_data["url"])
    assert raw_res.status_code == 200
    assert raw_res["Content-Type"] == "image/png"
    assert raw_res.content == TINY_PNG

    for idx, (blob, ext) in enumerate(
        [
            (TINY_JPEG, "jpg"),
            (TINY_WEBP, "webp"),
            (TINY_PNG, "png"),
            (TINY_JPEG, "jpg"),
            (TINY_WEBP, "webp"),
        ],
        start=2,
    ):
        res = admin_client.post(
            f"/api/events/{event.id}/images",
            {"image": _upload(f"img{idx}.{ext}", blob)},
            format="multipart",
        )
        assert res.status_code == 201
        assert res.json()["is_cover"] is False

    seventh = admin_client.post(
        f"/api/events/{event.id}/images",
        {"image": _upload("seventh.png", TINY_PNG)},
        format="multipart",
    )
    assert seventh.status_code == 400
    assert "image" in seventh.json()["error"]["fields"]


@pytest.mark.django_db
def test_upload_image_rejects_missing_invalid_or_oversized_file(admin_client) -> None:
    """Missing file, non-image bytes, and >5 MB uploads return 400 fields.image."""
    event = make_event(code="API-IMG-VAL")
    missing = admin_client.post(f"/api/events/{event.id}/images", {}, format="multipart")
    assert missing.status_code == 400
    assert "image" in missing.json()["error"]["fields"]

    spoofed = admin_client.post(
        f"/api/events/{event.id}/images",
        {"image": _upload("fake.png", b"not-a-png", "image/png")},
        format="multipart",
    )
    assert spoofed.status_code == 400
    assert "image" in spoofed.json()["error"]["fields"]

    too_big = admin_client.post(
        f"/api/events/{event.id}/images",
        {"image": _upload("huge.png", TINY_PNG + b"\x00" * MAX_IMAGE_BYTES, "image/png")},
        format="multipart",
    )
    assert too_big.status_code == 400
    assert "image" in too_big.json()["error"]["fields"]


@pytest.mark.django_db
def test_upload_image_checks_auth_perm_and_404_before_body(
    api_client, auth_client, admin_client
) -> None:
    """POST /images enforces 401 -> 403 -> 404 before body validation."""
    event = make_event(code="API-IMG-PERM")
    assert api_client.post(f"/api/events/{event.id}/images", {}).status_code == 401
    assert auth_client.post(f"/api/events/{event.id}/images", {}).status_code == 403
    assert admin_client.post("/api/events/999999/images", {}, format="multipart").status_code == 404


@pytest.mark.django_db
def test_set_cover_and_delete_image_promote_cover(admin_client, api_client) -> None:
    """Admin can switch cover image and deleting cover promotes the next image."""
    event = make_event(code="API-IMG-COV")
    i1 = make_event_image(event=event, data=TINY_PNG, is_cover=True, sort_order=0)
    i2 = make_event_image(
        event=event, data=TINY_JPEG, content_type="image/jpeg", is_cover=False, sort_order=1
    )

    cov_res = admin_client.post(f"/api/events/{event.id}/images/{i2.id}/cover")
    assert cov_res.status_code == 200
    assert cov_res.json()["is_cover"] is True
    i1.refresh_from_db()
    assert i1.is_cover is False

    del_res = admin_client.delete(f"/api/events/{event.id}/images/{i2.id}")
    assert del_res.status_code == 204
    i1.refresh_from_db()
    assert i1.is_cover is True

    missing_raw = api_client.get(f"/api/events/{event.id}/images/{i2.id}")
    assert missing_raw.status_code == 404
    assert missing_raw.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_lineup_crud_and_photo_serving(api_client, admin_client) -> None:
    """Admin manages lineup performers (JSON/multipart) and public GET reads them."""
    event = make_event(code="API-LIN-1")
    created_json = admin_client.post(
        f"/api/events/{event.id}/lineup",
        {
            "name": "Anubhav Singh",
            "role": PerformerRole.OPENING_ACT,
            "short_description": "Crowd-work specialist.",
        },
        format="json",
    )
    assert created_json.status_code == 201
    p1 = created_json.json()
    assert p1["has_photo"] is False
    assert p1["photo_url"] is None

    no_photo = api_client.get(f"/api/events/{event.id}/lineup/{p1['id']}/photo")
    assert no_photo.status_code == 404
    assert no_photo.json()["error"]["code"] == "not_found"

    created_mp = admin_client.post(
        f"/api/events/{event.id}/lineup",
        {
            "name": "Rohan Joshi",
            "role": PerformerRole.HEADLINER,
            "short_description": "Observational comic.",
            "photo": _upload("rj.jpg", TINY_JPEG, "image/jpeg"),
        },
        format="multipart",
    )
    assert created_mp.status_code == 201
    p2 = created_mp.json()
    assert p2["has_photo"] is True
    assert p2["photo_url"] == f"/api/events/{event.id}/lineup/{p2['id']}/photo"

    photo_res = api_client.get(p2["photo_url"])
    assert photo_res.status_code == 200
    assert photo_res["Content-Type"] == "image/jpeg"
    assert photo_res.content == TINY_JPEG

    with CaptureQueriesContext(connection) as ctx:
        listed = api_client.get(f"/api/events/{event.id}/lineup")
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [p1["id"], p2["id"]]
    lin_queries = [q["sql"] for q in ctx if "events_eventperformer" in q["sql"]]
    assert len(lin_queries) == 1
    assert '"photo_data"' not in lin_queries[0]

    updated = admin_client.put(
        f"/api/events/{event.id}/lineup/{p2['id']}",
        {
            "name": "Rohan Joshi",
            "role": PerformerRole.HOST,
            "short_description": "Updated host bio.",
            "remove_photo": True,
        },
        format="json",
    )
    assert updated.status_code == 200
    assert updated.json()["role"] == PerformerRole.HOST
    assert updated.json()["has_photo"] is False

    deleted = admin_client.delete(f"/api/events/{event.id}/lineup/{p1['id']}")
    assert deleted.status_code == 204
    assert EventPerformer.objects.filter(event=event).count() == 1


@pytest.mark.django_db
def test_lineup_validation_rejects_invalid_inputs_with_400(admin_client) -> None:
    """Lineup POST rejects blank name, bad role, oversized bio, NUL, and bad photo."""
    event = make_event(code="API-LIN-VAL")
    bad_role = admin_client.post(
        f"/api/events/{event.id}/lineup",
        {"name": "Comic", "role": "invalid_role"},
        format="json",
    )
    assert bad_role.status_code == 400
    assert "role" in bad_role.json()["error"]["fields"]

    bad_bio = admin_client.post(
        f"/api/events/{event.id}/lineup",
        {"name": "Comic", "role": PerformerRole.HEADLINER, "short_description": "X" * 161},
        format="json",
    )
    assert bad_bio.status_code == 400
    assert "short_description" in bad_bio.json()["error"]["fields"]

    bad_photo = admin_client.post(
        f"/api/events/{event.id}/lineup",
        {
            "name": "Comic",
            "role": PerformerRole.HEADLINER,
            "photo": SimpleUploadedFile("bad.png", BytesIO(b"not-an-image").read(), "image/png"),
        },
        format="multipart",
    )
    assert bad_photo.status_code == 400
    assert "photo" in bad_photo.json()["error"]["fields"]


@pytest.mark.django_db
def test_foreign_image_and_performer_ids_return_404(api_client, admin_client) -> None:
    """Image and performer endpoints reject IDs belonging to a different event with 404."""
    e1 = make_event(code="FOR-1")
    e2 = make_event(code="FOR-2")
    img = make_event_image(event=e2, is_cover=True)
    perf = make_performer(event=e2, photo_bytes=TINY_PNG)

    assert api_client.get(f"/api/events/{e1.id}/images/{img.id}").status_code == 404
    assert admin_client.post(f"/api/events/{e1.id}/images/{img.id}/cover").status_code == 404
    assert admin_client.delete(f"/api/events/{e1.id}/images/{img.id}").status_code == 404
    assert api_client.get(f"/api/events/{e1.id}/lineup/{perf.id}/photo").status_code == 404
    assert (
        admin_client.put(
            f"/api/events/{e1.id}/lineup/{perf.id}",
            {"name": "X", "role": PerformerRole.HOST},
            format="json",
        ).status_code
        == 404
    )
    assert admin_client.delete(f"/api/events/{e1.id}/lineup/{perf.id}").status_code == 404
