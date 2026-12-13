"""URL routes for account authentication endpoints."""

from django.urls import path

from apps.accounts.views import GoogleLoginView, LoginView, RefreshView, RegisterView

urlpatterns = [
    path("register", RegisterView.as_view(), name="auth-register"),
    path("login", LoginView.as_view(), name="auth-login"),
    path("refresh", RefreshView.as_view(), name="auth-refresh"),
    path("google", GoogleLoginView.as_view(), name="auth-google"),
]
