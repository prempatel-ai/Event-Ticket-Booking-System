"""URL routes for booking endpoints."""

from django.urls import path

from apps.bookings.views import BookView

urlpatterns = [
    path("events/<int:pk>/book", BookView.as_view(), name="event-book"),
]
