"""Transactional services for event images and performer lineup stored in PostgreSQL."""

from django.db import transaction

from apps.common.exceptions import (
    DomainValidationError,
    EventImageNotFound,
    EventNotFound,
    EventPerformerNotFound,
)
from apps.events.constants import (
    MAX_EVENT_IMAGES,
    MAX_IMAGE_BYTES,
    PERFORMER_NAME_MAX_LENGTH,
    PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH,
    PerformerRole,
    is_valid_pk,
)
from apps.events.models import Event, EventImage, EventPerformer
from apps.events.rules import detect_image_content_type


def _validate_image_bytes(raw: bytes, field_name: str) -> str:
    """Validate non-empty <= 5 MB image bytes and return detected MIME content type."""
    if not raw:
        raise DomainValidationError({field_name: ["Image file must not be empty."]})
    if len(raw) > MAX_IMAGE_BYTES:
        raise DomainValidationError({field_name: ["Image must be 5 MB or smaller."]})
    content_type = detect_image_content_type(raw)
    if content_type is None:
        raise DomainValidationError(
            {field_name: ["Unsupported image format. Upload JPG, PNG, or WebP."]}
        )
    return content_type


def _lock_event(event_id: int) -> Event:
    """Lock and return the parent Event row inside a transaction, or raise EventNotFound."""
    if not is_valid_pk(event_id):
        raise EventNotFound()
    try:
        return Event.objects.select_for_update().get(pk=event_id)
    except Event.DoesNotExist as exc:
        raise EventNotFound() from exc


def _validate_performer_fields(
    name: str,
    role: str,
    short_description: str,
) -> tuple[str, str, str]:
    """Normalize and validate performer text fields and role."""
    cleaned_name = name.strip()
    if not cleaned_name:
        raise DomainValidationError({"name": ["This field may not be blank."]})
    if len(cleaned_name) > PERFORMER_NAME_MAX_LENGTH:
        raise DomainValidationError(
            {"name": [f"Ensure this value has at most {PERFORMER_NAME_MAX_LENGTH} characters."]}
        )
    if role not in PerformerRole.values:
        raise DomainValidationError({"role": ["Select a valid performer role."]})
    cleaned_desc = short_description.strip()
    if len(cleaned_desc) > PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH:
        raise DomainValidationError(
            {
                "short_description": [
                    f"Ensure this value has at most "
                    f"{PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH} characters."
                ]
            }
        )
    return cleaned_name, role, cleaned_desc


class EventImageService:
    """Application service managing event gallery images and cover selection."""

    def add_image(self, event_id: int, *, data: bytes, filename: str = "") -> EventImage:
        """Store up to 6 JPG/PNG/WebP images per event, making the first the cover."""
        content_type = _validate_image_bytes(data, "image")
        with transaction.atomic():
            event = _lock_event(event_id)
            existing = list(
                EventImage.objects.filter(event_id=event.id).order_by("sort_order", "id")
            )
            if len(existing) >= MAX_EVENT_IMAGES:
                raise DomainValidationError(
                    {"image": [f"An event can have at most {MAX_EVENT_IMAGES} images."]}
                )
            next_order = (existing[-1].sort_order + 1) if existing else 0
            return EventImage.objects.create(
                event=event,
                data=data,
                content_type=content_type,
                filename=filename[:255],
                size_bytes=len(data),
                is_cover=len(existing) == 0,
                sort_order=next_order,
            )

    def set_cover(self, event_id: int, image_id: int) -> EventImage:
        """Promote the target image to cover, clearing any previous cover atomically."""
        if not is_valid_pk(event_id):
            raise EventNotFound()
        if not is_valid_pk(image_id):
            raise EventImageNotFound()
        with transaction.atomic():
            _lock_event(event_id)
            image = EventImage.objects.filter(pk=image_id, event_id=event_id).first()
            if image is None:
                raise EventImageNotFound()
            if not image.is_cover:
                EventImage.objects.filter(event_id=event_id, is_cover=True).update(is_cover=False)
                image.is_cover = True
                image.save(update_fields=["is_cover"])
            return image

    def delete_image(self, event_id: int, image_id: int) -> None:
        """Delete an event image and promote the next remaining image if it was cover."""
        if not is_valid_pk(event_id):
            raise EventNotFound()
        if not is_valid_pk(image_id):
            raise EventImageNotFound()
        with transaction.atomic():
            _lock_event(event_id)
            image = EventImage.objects.filter(pk=image_id, event_id=event_id).first()
            if image is None:
                raise EventImageNotFound()
            was_cover = image.is_cover
            image.delete()
            if was_cover:
                replacement = (
                    EventImage.objects.filter(event_id=event_id)
                    .order_by("sort_order", "id")
                    .first()
                )
                if replacement is not None:
                    replacement.is_cover = True
                    replacement.save(update_fields=["is_cover"])


class LineupService:
    """Application service managing event lineup performers and optional photos."""

    def add_performer(
        self,
        event_id: int,
        *,
        name: str,
        role: str,
        short_description: str = "",
        photo_bytes: bytes | None = None,
    ) -> EventPerformer:
        """Add a performer to an event lineup with optional validated photo bytes."""
        cleaned_name, valid_role, cleaned_desc = _validate_performer_fields(
            name, role, short_description
        )
        photo_ct = _validate_image_bytes(photo_bytes, "photo") if photo_bytes is not None else ""
        with transaction.atomic():
            event = _lock_event(event_id)
            last = (
                EventPerformer.objects.filter(event_id=event.id)
                .order_by("-sort_order", "-id")
                .first()
            )
            next_order = (last.sort_order + 1) if last is not None else 0
            return EventPerformer.objects.create(
                event=event,
                name=cleaned_name,
                role=valid_role,
                short_description=cleaned_desc,
                photo_data=photo_bytes,
                photo_content_type=photo_ct,
                photo_size_bytes=len(photo_bytes) if photo_bytes is not None else None,
                sort_order=next_order,
            )

    def update_performer(
        self,
        event_id: int,
        performer_id: int,
        *,
        name: str,
        role: str,
        short_description: str = "",
        photo_bytes: bytes | None = None,
        remove_photo: bool = False,
    ) -> EventPerformer:
        """Update performer details and optionally replace or clear the stored photo."""
        cleaned_name, valid_role, cleaned_desc = _validate_performer_fields(
            name, role, short_description
        )
        photo_ct = _validate_image_bytes(photo_bytes, "photo") if photo_bytes is not None else None
        if not is_valid_pk(event_id):
            raise EventNotFound()
        if not is_valid_pk(performer_id):
            raise EventPerformerNotFound()
        with transaction.atomic():
            _lock_event(event_id)
            performer = EventPerformer.objects.filter(pk=performer_id, event_id=event_id).first()
            if performer is None:
                raise EventPerformerNotFound()
            performer.name = cleaned_name
            performer.role = valid_role
            performer.short_description = cleaned_desc
            if remove_photo:
                performer.photo_data = None
                performer.photo_content_type = ""
                performer.photo_size_bytes = None
            elif photo_bytes is not None and photo_ct is not None:
                performer.photo_data = photo_bytes
                performer.photo_content_type = photo_ct
                performer.photo_size_bytes = len(photo_bytes)
            performer.save()
            return performer

    def delete_performer(self, event_id: int, performer_id: int) -> None:
        """Remove a performer from an event's lineup."""
        if not is_valid_pk(event_id):
            raise EventNotFound()
        if not is_valid_pk(performer_id):
            raise EventPerformerNotFound()
        with transaction.atomic():
            _lock_event(event_id)
            deleted, _ = EventPerformer.objects.filter(pk=performer_id, event_id=event_id).delete()
            if deleted == 0:
                raise EventPerformerNotFound()


def get_event_image_service() -> EventImageService:
    """Return the EventImageService instance for views."""
    return EventImageService()


def get_lineup_service() -> LineupService:
    """Return the LineupService instance for views."""
    return LineupService()
