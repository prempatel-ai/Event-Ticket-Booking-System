"""URL routes for booking endpoints."""

from django.urls import path

from apps.bookings.views import (
    AdminActivityView,
    AdminBookingsView,
    AdminCheckInSummaryView,
    AdminCheckInView,
    AdminPaymentStatusView,
    AdminSpreadBookingsView,
    BookView,
    CancelView,
    CreatePaymentOrderView,
    MarkNotificationsReadView,
    MyBookingCheckinsView,
    MyBookingsView,
    MyNotificationsView,
    VerifyPaymentView,
)

urlpatterns = [
    path("events/<int:pk>/book", BookView.as_view(), name="event-book"),
    path(
        "events/<int:pk>/payment/order",
        CreatePaymentOrderView.as_view(),
        name="event-payment-order",
    ),
    path(
        "events/<int:pk>/payment/verify",
        VerifyPaymentView.as_view(),
        name="event-payment-verify",
    ),
    path("bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path("bookings/me/checkins", MyBookingCheckinsView.as_view(), name="my-booking-checkins"),
    path("bookings/<int:pk>/cancel", CancelView.as_view(), name="booking-cancel"),
    path("notifications/me", MyNotificationsView.as_view(), name="my-notifications"),
    path(
        "notifications/me/read",
        MarkNotificationsReadView.as_view(),
        name="mark-notifications-read",
    ),
    path("admin/bookings", AdminBookingsView.as_view(), name="admin-bookings"),
    path(
        "admin/bookings/spread-history",
        AdminSpreadBookingsView.as_view(),
        name="admin-bookings-spread",
    ),
    path("admin/activity", AdminActivityView.as_view(), name="admin-activity"),
    path("admin/check-in", AdminCheckInView.as_view(), name="admin-check-in"),
    path(
        "admin/check-in/summary",
        AdminCheckInSummaryView.as_view(),
        name="admin-check-in-summary",
    ),
    path("admin/payments/status", AdminPaymentStatusView.as_view(), name="admin-payments-status"),
]
