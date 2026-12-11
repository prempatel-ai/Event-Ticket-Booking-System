"""URL routes for event endpoints."""

from django.urls import path

from apps.events.views import EventListView

urlpatterns = [
    path("events", EventListView.as_view(), name="event-list"),
]
