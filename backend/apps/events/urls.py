"""URL routes for event endpoints."""

from django.urls import path

from apps.events.views import EventDetailView, EventListView, EventSearchView

urlpatterns = [
    path("events", EventListView.as_view(), name="event-list"),
    path("events/search", EventSearchView.as_view(), name="event-search"),
    path("events/<int:pk>", EventDetailView.as_view(), name="event-detail"),
]
