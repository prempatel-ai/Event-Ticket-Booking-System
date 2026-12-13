"""Tests for JwtGoogleVerifier claim, signature, leeway, and JWKS error handling."""

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from apps.accounts.google import GoogleIdentity, JwtGoogleVerifier
from apps.common.clock import FixedClock
from apps.common.exceptions import GoogleUnavailable, InvalidGoogleToken

CLIENT_ID = "123456-test.apps.googleusercontent.com"
NOW = datetime(2027, 1, 15, 12, 0, 0, tzinfo=UTC)


def _generate_rsa_pair():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    return private_key, public_key


def _make_jwks_client(public_key):
    class _FakeJwksClient:
        def get_signing_key_from_jwt(self, _token: str):
            return SimpleNamespace(key=public_key)

    return _FakeJwksClient()


def _build_token(private_key, clock: FixedClock, **overrides) -> str:
    now_ts = int(clock.now().timestamp())
    payload = {
        "iss": "https://accounts.google.com",
        "aud": CLIENT_ID,
        "sub": "google-sub-123",
        "email": "asha@example.com",
        "email_verified": True,
        "name": "Asha Rao",
        "iat": now_ts - 60,
        "exp": now_ts + 3600,
    }
    for k, v in overrides.items():
        if v is None:
            payload.pop(k, None)
        else:
            payload[k] = v
    return jwt.encode(payload, private_key, algorithm="RS256", headers={"kid": "test-kid"})


def test_valid_token_returns_identity() -> None:
    """Valid RS256 Google ID token returns GoogleIdentity."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    identity = verifier.verify(_build_token(priv, clock))
    assert identity == GoogleIdentity(
        sub="google-sub-123",
        email="asha@example.com",
        email_verified=True,
        name="Asha Rao",
    )


def test_wrong_audience_rejected() -> None:
    """Token with wrong aud raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, aud="other-client"))


def test_wrong_issuer_rejected() -> None:
    """Token with non-Google issuer raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, iss="https://evil.example.com"))


@pytest.mark.parametrize("issuer", ["https://accounts.google.com", "accounts.google.com"])
def test_accepts_both_google_issuer_forms(issuer: str) -> None:
    """Both documented Google issuer strings are accepted."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    identity = verifier.verify(_build_token(priv, clock, iss=issuer))
    assert identity.sub == "google-sub-123"


def test_expired_token_rejected() -> None:
    """Token expired beyond the 10-second leeway raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    expired_ts = int((NOW - timedelta(seconds=11)).timestamp())
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, exp=expired_ts))


def test_token_issued_in_the_future_rejected() -> None:
    """Token with iat more than 10 seconds in the future raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    future_ts = int((NOW + timedelta(seconds=11)).timestamp())
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, iat=future_ts))


def test_ten_second_clock_leeway_accepted() -> None:
    """Tokens within 10 seconds of exp/iat boundaries are accepted."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    near_exp = int((NOW - timedelta(seconds=5)).timestamp())
    near_iat = int((NOW + timedelta(seconds=10)).timestamp())
    identity = verifier.verify(_build_token(priv, clock, exp=near_exp, iat=near_iat))
    assert identity.email == "asha@example.com"


def test_email_not_verified_rejected() -> None:
    """Token with email_verified=False raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, email_verified=False))


def test_missing_email_rejected() -> None:
    """Token missing email claim raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, email=None))


def test_missing_sub_rejected() -> None:
    """Token missing sub claim raises InvalidGoogleToken."""
    priv, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv, clock, sub=None))


def test_bad_signature_rejected() -> None:
    """Token signed by a different RSA key raises InvalidGoogleToken."""
    priv1, _ = _generate_rsa_pair()
    _, pub2 = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub2))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(_build_token(priv1, clock))


def test_alg_none_rejected() -> None:
    """Unsigned alg=none token raises InvalidGoogleToken."""
    _, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    now_ts = int(NOW.timestamp())
    token = jwt.encode(
        {
            "iss": "https://accounts.google.com",
            "aud": CLIENT_ID,
            "sub": "s",
            "email": "a@x.com",
            "email_verified": True,
            "iat": now_ts,
            "exp": now_ts + 300,
        },
        key="",
        algorithm="none",
    )
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(token)


def test_hs256_signed_with_public_key_rejected() -> None:
    """Algorithm-confusion HS256 token signed with RSA public key PEM is rejected."""
    import base64
    import hashlib
    import hmac
    import json

    _, pub = _generate_rsa_pair()
    pub_pem = pub.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    now_ts = int(NOW.timestamp())
    def b64(raw: bytes) -> str:
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")
    header = b64(json.dumps({"alg": "HS256", "typ": "JWT", "kid": "test-kid"}).encode())
    payload = b64(
        json.dumps(
            {
                "iss": "https://accounts.google.com",
                "aud": CLIENT_ID,
                "sub": "s",
                "email": "a@x.com",
                "email_verified": True,
                "iat": now_ts,
                "exp": now_ts + 300,
            }
        ).encode()
    )
    sig = b64(hmac.new(pub_pem, f"{header}.{payload}".encode(), hashlib.sha256).digest())
    with pytest.raises(InvalidGoogleToken):
        verifier.verify(f"{header}.{payload}.{sig}")


def test_malformed_token_rejected() -> None:
    """Malformed non-JWT string raises InvalidGoogleToken."""
    _, pub = _generate_rsa_pair()
    clock = FixedClock(NOW)
    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_make_jwks_client(pub))
    with pytest.raises(InvalidGoogleToken):
        verifier.verify("not.a.jwt")


def test_key_fetch_failure_maps_to_google_unavailable() -> None:
    """Network/JWKS fetch errors raise GoogleUnavailable."""
    priv, _ = _generate_rsa_pair()
    clock = FixedClock(NOW)

    class _FailingJwksClient:
        def get_signing_key_from_jwt(self, _token: str):
            raise jwt.PyJWKClientConnectionError("network timeout")

    verifier = JwtGoogleVerifier(CLIENT_ID, clock, jwks_client=_FailingJwksClient())
    with pytest.raises(GoogleUnavailable):
        verifier.verify(_build_token(priv, clock))


def test_verifier_module_never_reads_real_clock() -> None:
    """apps.accounts.google must not import datetime.now or time.time."""
    import inspect

    import apps.accounts.google as google_mod

    source = inspect.getsource(google_mod)
    assert "datetime.now" not in source
    assert "time.time" not in source
