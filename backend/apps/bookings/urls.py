"""URL routes for booking endpoints."""

from django.urls import path

from apps.bookings.views import BookView, CancelView

urlpatterns = [
    path("events/<int:pk>/book", BookView.as_view(), name="event-book"),
    path("bookings/<int:pk>/cancel", CancelView.as_view(), name="booking-cancel"),
]
