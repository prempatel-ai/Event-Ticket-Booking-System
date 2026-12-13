"""URL routes for event endpoints."""

from django.urls import path

from apps.events.views import (
    EventAddSeatsView,
    EventCheckInToggleView,
    EventCoversView,
    EventDetailView,
    EventImageCoverView,
    EventImageDetailView,
    EventImageListCreateView,
    EventLineupDetailView,
    EventLineupListCreateView,
    EventListView,
    EventPerformerPhotoView,
    EventSearchView,
)

urlpatterns = [
    path("events", EventListView.as_view(), name="event-list"),
    path("events/covers", EventCoversView.as_view(), name="event-covers"),
    path("events/search", EventSearchView.as_view(), name="event-search"),
    path("events/<int:pk>", EventDetailView.as_view(), name="event-detail"),
    path("events/<int:pk>/add-seats", EventAddSeatsView.as_view(), name="event-add-seats"),
    path("events/<int:pk>/check-in", EventCheckInToggleView.as_view(), name="event-check-in-toggle"),
    path("events/<int:pk>/images", EventImageListCreateView.as_view(), name="event-image-list"),
    path(
        "events/<int:pk>/images/<int:image_id>",
        EventImageDetailView.as_view(),
        name="event-image-detail",
    ),
    path(
        "events/<int:pk>/images/<int:image_id>/cover",
        EventImageCoverView.as_view(),
        name="event-image-cover",
    ),
    path(
        "events/<int:pk>/lineup",
        EventLineupListCreateView.as_view(),
        name="event-lineup-list",
    ),
    path(
        "events/<int:pk>/lineup/<int:performer_id>",
        EventLineupDetailView.as_view(),
        name="event-lineup-detail",
    ),
    path(
        "events/<int:pk>/lineup/<int:performer_id>/photo",
        EventPerformerPhotoView.as_view(),
        name="event-performer-photo",
    ),
]
