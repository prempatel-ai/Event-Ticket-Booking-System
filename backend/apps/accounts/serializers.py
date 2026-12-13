"""Serializers for user registration and public user payloads."""

from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.accounts.models import User
from apps.accounts.services import DUPLICATE_EMAIL_MESSAGE
from apps.common.validators import SafeCharField


class UserSerializer(serializers.ModelSerializer):
    """Read serializer for public user account details."""

    class Meta:
        """Fields exposed in auth responses."""

        model = User
        fields = ["id", "name", "email", "is_staff"]
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    """Validate and normalize registration input payloads."""

    name = serializers.CharField(max_length=150, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True)

    def validate_email(self, value: str) -> str:
        """Strip, lowercase, and reject already-registered emails."""
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError(DUPLICATE_EMAIL_MESSAGE)
        return normalized

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        """Run Django's configured password validators against the candidate user."""
        candidate = User(
            email=attrs.get("email", ""),
            name=attrs.get("name", ""),
        )
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)}) from exc
        return attrs


class LoginSerializer(serializers.Serializer):
    """Validate and normalize login credential payloads."""

    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value: str) -> str:
        """Strip whitespace and lowercase the submitted email."""
        return value.strip().lower()


class StrictTokenField(SafeCharField):
    """SafeCharField requiring an explicit str type for ID tokens."""

    def to_internal_value(self, data: Any) -> str:
        """Reject non-string inputs before SafeCharField validation."""
        if not isinstance(data, str):
            raise serializers.ValidationError("Must be a string.")
        return super().to_internal_value(data)


class GoogleLoginSerializer(serializers.Serializer):
    """Validate Google ID token payload for POST /api/auth/google."""

    id_token = StrictTokenField(max_length=4096, trim_whitespace=True, allow_blank=False)
