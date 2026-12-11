"""Domain services for event write operations."""

from apps.events.services.event_service import EventService, get_event_service

__all__ = ["EventService", "get_event_service"]
