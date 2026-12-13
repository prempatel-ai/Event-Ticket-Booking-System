"""Framework-independent domain exceptions mapped to HTTP errors at the API edge."""


class DomainError(Exception):
    """Base domain exception carrying a stable error code and safe user message."""

    code: str = "domain_error"
    default_message: str = "A domain rule was violated."

    def __init__(self, message: str | None = None) -> None:
        """Initialize the domain error with an optional custom message."""
        self.message = message or self.default_message
        super().__init__(self.message)


class InvalidCredentials(DomainError):
    """Raised when login fails for an unknown email, bad password, or inactive user."""

    code = "invalid_credentials"
    default_message = "Email or password is incorrect."


class NotBookingOwner(DomainError):
    """Raised when a user tries to cancel a booking owned by another account."""

    code = "permission_denied"
    default_message = "You can only cancel your own bookings."


class EventNotFound(DomainError):
    """Raised when a requested event does not exist."""

    code = "not_found"
    default_message = "Event not found."


class EventImageNotFound(DomainError):
    """Raised when a requested event image does not exist."""

    code = "not_found"
    default_message = "Event image not found."


class EventPerformerNotFound(DomainError):
    """Raised when a requested lineup performer or photo does not exist."""

    code = "not_found"
    default_message = "Performer not found."


class BookingNotFound(DomainError):
    """Raised when a requested booking does not exist."""

    code = "not_found"
    default_message = "Booking not found."


class NotEnoughSeats(DomainError):
    """Raised when requested tickets exceed remaining available seats."""

    code = "not_enough_seats"
    default_message = "Not enough seats available."


class EventAlreadyStarted(DomainError):
    """Raised when booking or cancelling an event at or after its start time."""

    code = "event_started"
    default_message = "This event has already started."


class BookingAlreadyCancelled(DomainError):
    """Raised when attempting to cancel an already cancelled booking."""

    code = "already_cancelled"
    default_message = "This booking is already cancelled."


class EventHasBookings(DomainError):
    """Raised when deleting an event that has existing booking records."""

    code = "event_has_bookings"
    default_message = "This event has bookings and cannot be deleted."


class DomainValidationError(DomainError):
    """Raised when domain/persistence checks detect field validation failures."""

    code = "validation_error"
    default_message = "Invalid input."

    def __init__(
        self,
        fields: dict[str, list[str]] | None = None,
        message: str | None = None,
    ) -> None:
        """Initialize with optional field-level error lists and custom message."""
        self.fields = fields if fields is not None else {}
        super().__init__(message)


class InvalidGoogleToken(DomainError):
    """Raised when Google ID token signature, format, or claims fail verification."""

    code = "invalid_google_token"
    default_message = "Google sign-in failed. Try again."


class GoogleNotConfigured(DomainError):
    """Raised when Google sign-in is requested without GOOGLE_CLIENT_ID configured."""

    code = "google_not_configured"
    default_message = "Google sign-in is not available."


class GoogleUnavailable(DomainError):
    """Raised when Google's public JWKS keys cannot be fetched."""

    code = "google_unavailable"
    default_message = "Google sign-in is temporarily unavailable."


class PaymentNotConfigured(DomainError):
    """Raised when Razorpay payment is requested without API keys configured."""

    code = "payment_not_configured"
    default_message = "Online payment is not available."


class PaymentVerificationFailed(DomainError):
    """Raised when Razorpay payment signature verification fails."""

    code = "payment_verification_failed"
    default_message = "Payment verification failed."


class PaymentGatewayError(DomainError):
    """Raised when the payment gateway returns an error or is unreachable."""

    code = "payment_gateway_error"
    default_message = "Payment gateway is temporarily unavailable."
