"""Tests for Razorpay order creation, signature verification, refunds, and admin payment status."""

import hashlib
import hmac
from decimal import Decimal

import pytest
from django.test import override_settings

from apps.bookings.razorpay import LiveRazorpayGateway, RazorpayOrder
from apps.bookings.services.booking_service import BookingService
from apps.bookings.services.payment_service import PaymentService
from tests.factories import make_event


def _sign(secret: str, order_id: str, payment_id: str) -> str:
    return hmac.new(
        secret.encode(),
        f"{order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()


class FakeRazorpayGateway:
    """In-memory Razorpay gateway double for API tests."""

    def __init__(self, key_id: str = "rzp_test_1234567890", secret: str = "secret_xyz") -> None:
        self.key_id = key_id
        self.secret = secret
        self.created_orders: list[dict] = []

    def create_order(
        self, amount_paise: int, currency: str, receipt: str, notes=None
    ) -> RazorpayOrder:
        self.created_orders.append(
            {"amount": amount_paise, "currency": currency, "receipt": receipt}
        )
        return RazorpayOrder(
            id="order_test_001",
            amount=amount_paise,
            currency=currency,
            key_id=self.key_id,
        )

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        return LiveRazorpayGateway(self.key_id, self.secret).verify_signature(
            order_id, payment_id, signature
        )


def test_live_gateway_verifies_hmac_sha256() -> None:
    """LiveRazorpayGateway accepts valid HMAC-SHA256 and rejects tampered inputs."""
    gw = LiveRazorpayGateway("rzp_test_abc", "my_secret")
    sig = _sign("my_secret", "order_1", "pay_1")
    assert gw.verify_signature("order_1", "pay_1", sig) is True
    assert gw.verify_signature("order_1", "pay_2", sig) is False
    assert gw.verify_signature("order_1", "pay_1", "bad_sig") is False
    assert gw.verify_signature("", "pay_1", sig) is False


@pytest.mark.django_db
def test_create_order_requires_auth(api_client, fixed_clock) -> None:
    """Anonymous callers get 401 on payment order creation."""
    event = make_event(ticket_price=Decimal("250.00"), seats_available=10)
    resp = api_client.post(f"/api/events/{event.id}/payment/order", {"tickets": 2}, format="json")
    assert resp.status_code == 401


@pytest.mark.django_db
@override_settings(RAZORPAY_KEY_ID="", RAZORPAY_KEY_SECRET="")
def test_create_order_returns_503_when_unconfigured(auth_client, fixed_clock) -> None:
    """Missing Razorpay keys returns 503 payment_not_configured."""
    event = make_event(ticket_price=Decimal("250.00"), seats_available=10)
    resp = auth_client.post(f"/api/events/{event.id}/payment/order", {"tickets": 2}, format="json")
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "payment_not_configured"


@pytest.mark.django_db
def test_create_order_and_verify_payment_flow(
    monkeypatch, auth_client, admin_client, user, fixed_clock
) -> None:
    """Verify order creation, signature check, refund on cancel, and admin visibility."""
    gw = FakeRazorpayGateway()
    monkeypatch.setattr(
        "apps.bookings.views.get_payment_service",
        lambda: PaymentService(fixed_clock, gw, BookingService(fixed_clock)),
    )
    event = make_event(ticket_price=Decimal("499.00"), seats_available=5)

    # 1. Create order
    order_resp = auth_client.post(
        f"/api/events/{event.id}/payment/order", {"tickets": 2}, format="json"
    )
    assert order_resp.status_code == 200
    order_body = order_resp.json()
    assert order_body["orderId"] == "order_test_001"
    assert order_body["amount"] == 99800
    assert order_body["currency"] == "INR"
    assert order_body["keyId"] == "rzp_test_1234567890"
    assert order_body["prefill"]["email"] == user.email

    # 2. Invalid signature is rejected without decrementing seats
    bad_verify = auth_client.post(
        f"/api/events/{event.id}/payment/verify",
        {
            "tickets": 2,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_999",
            "razorpay_signature": "tampered",
        },
        format="json",
    )
    assert bad_verify.status_code == 400
    assert bad_verify.json()["error"]["code"] == "payment_verification_failed"
    event.refresh_from_db()
    assert event.seats_available == 5

    # 3. Valid signature creates booking and decrements seats
    valid_sig = _sign(gw.secret, "order_test_001", "pay_test_999")
    verify_resp = auth_client.post(
        f"/api/events/{event.id}/payment/verify",
        {
            "tickets": 2,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_999",
            "razorpay_signature": valid_sig,
        },
        format="json",
    )
    assert verify_resp.status_code == 201
    booking_data = verify_resp.json()
    assert booking_data["tickets"] == 2
    assert booking_data["payment_provider"] == "razorpay"
    assert booking_data["payment_order_id"] == "order_test_001"
    assert booking_data["payment_id"] == "pay_test_999"
    assert booking_data["payment_status"] == "paid"
    event.refresh_from_db()
    assert event.seats_available == 3

    # 4. Idempotent retry returns 200 and does not double-decrement seats
    retry_resp = auth_client.post(
        f"/api/events/{event.id}/payment/verify",
        {
            "tickets": 2,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_999",
            "razorpay_signature": valid_sig,
        },
        format="json",
    )
    assert retry_resp.status_code == 200
    assert retry_resp.json()["id"] == booking_data["id"]
    event.refresh_from_db()
    assert event.seats_available == 3

    # 5. Admin bookings endpoint exposes Razorpay payment fields
    admin_list = admin_client.get("/api/admin/bookings")
    assert admin_list.status_code == 200
    row = admin_list.json()[0]
    assert row["payment_provider"] == "razorpay"
    assert row["payment_order_id"] == "order_test_001"
    assert row["payment_id"] == "pay_test_999"
    assert row["payment_status"] == "paid"

    # 6. Cancelling marks payment_status as refunded and restores seats
    cancel_resp = auth_client.post(f"/api/bookings/{booking_data['id']}/cancel")
    assert cancel_resp.status_code == 200
    event.refresh_from_db()
    assert event.seats_available == 5
    admin_after = admin_client.get("/api/admin/bookings").json()[0]
    assert admin_after["payment_status"] == "refunded"


@pytest.mark.django_db
def test_create_order_rejects_free_event(monkeypatch, auth_client, fixed_clock) -> None:
    """Free events return 400 validation_error on payment order creation."""
    gw = FakeRazorpayGateway()
    monkeypatch.setattr(
        "apps.bookings.views.get_payment_service",
        lambda: PaymentService(fixed_clock, gw, BookingService(fixed_clock)),
    )
    event = make_event(ticket_price=Decimal("0.00"), seats_available=10)
    resp = auth_client.post(f"/api/events/{event.id}/payment/order", {"tickets": 1}, format="json")
    assert resp.status_code == 400
    assert resp.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
@override_settings(RAZORPAY_KEY_ID="rzp_test_1234567890abcdef", RAZORPAY_KEY_SECRET="sec_123")
def test_admin_payment_status_endpoint(auth_client, admin_client) -> None:
    """Staff receives Razorpay test/live mode status without secrets; regular users get 403."""
    assert auth_client.get("/api/admin/payments/status").status_code == 403
    resp = admin_client.get("/api/admin/payments/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["configured"] is True
    assert data["mode"] == "test"
    assert data["keyPrefix"].startswith("rzp_test_")
    assert "sec_123" not in str(data)
