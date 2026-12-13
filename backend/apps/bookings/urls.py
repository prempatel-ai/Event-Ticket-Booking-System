"""URL routes for booking endpoints."""

from django.urls import path

from apps.bookings.views import (
    AdminActivityView,
    AdminBookingsView,
    BookView,
    CancelView,
    MyBookingsView,
)

urlpatterns = [
    path("events/<int:pk>/book", BookView.as_view(), name="event-book"),
    path("bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path("bookings/<int:pk>/cancel", CancelView.as_view(), name="booking-cancel"),
    path("admin/bookings", AdminBookingsView.as_view(), name="admin-bookings"),
    path("admin/activity", AdminActivityView.as_view(), name="admin-activity"),
]
