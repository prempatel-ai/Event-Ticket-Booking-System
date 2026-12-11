"""Root URL configuration for the Event Ticket Booking System."""

from django.contrib import admin
from django.urls import include, path

from apps.common.views import ApiNotFoundView

handler500 = "apps.common.error_handler.json_server_error"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.events.urls")),
    path("api/", include("apps.bookings.urls")),
    path("api/<path:rest>", ApiNotFoundView.as_view(), name="api-not-found"),
]
