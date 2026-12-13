"""Razorpay Orders API client and HMAC-SHA256 signature verification."""

import base64
import hashlib
import hmac
import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Protocol

from django.conf import settings

from apps.common.exceptions import PaymentGatewayError, PaymentNotConfigured

RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders"


@dataclass(frozen=True)
class RazorpayOrder:
    """Minimal representation of a created Razorpay order."""

    id: str
    amount: int
    currency: str
    key_id: str


class RazorpayGateway(Protocol):
    """Port for creating Razorpay orders and verifying checkout signatures."""

    def create_order(
        self,
        amount_paise: int,
        currency: str,
        receipt: str,
        notes: dict[str, str] | None = None,
    ) -> RazorpayOrder:
        """Create a payment order with the gateway and return order metadata."""

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        """Return True iff the Razorpay HMAC-SHA256 signature is valid."""


class LiveRazorpayGateway:
    """Production/test Razorpay REST client using stdlib urllib and hmac."""

    def __init__(self, key_id: str, key_secret: str, timeout: float = 10.0) -> None:
        """Initialize with Razorpay key ID and secret."""
        self._key_id = key_id
        self._key_secret = key_secret
        self._timeout = timeout

    def create_order(
        self,
        amount_paise: int,
        currency: str,
        receipt: str,
        notes: dict[str, str] | None = None,
    ) -> RazorpayOrder:
        """Call POST /v1/orders on Razorpay and return the created order."""
        payload = {
            "amount": amount_paise,
            "currency": currency,
            "receipt": receipt,
            "notes": notes or {},
        }
        token = base64.b64encode(f"{self._key_id}:{self._key_secret}".encode()).decode("ascii")
        req = urllib.request.Request(
            RAZORPAY_ORDERS_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Basic {token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self._timeout) as resp:
                data: dict[str, Any] = json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
            raise PaymentGatewayError() from exc

        order_id = str(data.get("id", ""))
        if not order_id:
            raise PaymentGatewayError()
        return RazorpayOrder(
            id=order_id,
            amount=int(data.get("amount", amount_paise)),
            currency=str(data.get("currency", currency)),
            key_id=self._key_id,
        )

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        """Verify Razorpay's checkout signature using constant-time comparison."""
        if not order_id or not payment_id or not signature:
            return False
        message = f"{order_id}|{payment_id}".encode()
        expected = hmac.new(self._key_secret.encode(), message, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, signature.strip())


def get_razorpay_gateway() -> RazorpayGateway:
    """Resolve the active Razorpay gateway or raise PaymentNotConfigured."""
    key_id = getattr(settings, "RAZORPAY_KEY_ID", "").strip()
    key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "").strip()
    if not key_id or not key_secret:
        raise PaymentNotConfigured()
    return LiveRazorpayGateway(key_id=key_id, key_secret=key_secret)
