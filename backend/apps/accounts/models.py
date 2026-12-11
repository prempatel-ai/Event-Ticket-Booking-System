"""Account models for user identity and authentication."""

from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Stub custom user model so AUTH_USER_MODEL is bound before migration 0001."""

    pass
