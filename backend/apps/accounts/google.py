"""Google Identity Services ID token verification using PyJWT and injected clock."""

from dataclasses import dataclass
from typing import Any, Protocol
from urllib.error import URLError

import jwt

from apps.common.clock import Clock
from apps.common.exceptions import GoogleUnavailable, InvalidGoogleToken

GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = frozenset({"https://accounts.google.com", "accounts.google.com"})
CLOCK_LEEWAY_SECONDS = 10


@dataclass(frozen=True)
class GoogleIdentity:
    """Verified identity claims extracted from a Google ID token."""

    sub: str
    email: str
    email_verified: bool
    name: str


class GoogleTokenVerifier(Protocol):
    """Protocol for verifying a raw Google ID token string."""

    def verify(self, id_token: str) -> GoogleIdentity:
        """Verify and decode a Google ID token into a GoogleIdentity."""


class JwtGoogleVerifier:
    """Verify Google RS256 ID tokens against Google's JWKS and an injected Clock."""

    def __init__(
        self,
        client_id: str,
        clock: Clock,
        jwks_client: Any = None,
    ) -> None:
        """Configure verifier with expected OAuth client ID, clock, and optional JWKS client."""
        self._client_id = client_id
        self._clock = clock
        self._jwks_client = (
            jwks_client
            if jwks_client is not None
            else jwt.PyJWKClient(GOOGLE_JWKS_URL, cache_keys=True, lifespan=3600, timeout=5)
        )

    def verify(self, id_token: str) -> GoogleIdentity:
        """Verify token signature, issuer, audience, timestamps, and verified email."""
        signing_key = self._get_signing_key(id_token)
        claims = self._decode_claims(id_token, signing_key.key)
        self._validate_claims(claims)
        return GoogleIdentity(
            sub=str(claims["sub"]),
            email=str(claims["email"]),
            email_verified=True,
            name=str(claims.get("name") or ""),
        )

    def _get_signing_key(self, id_token: str) -> Any:
        """Fetch matching JWKS signing key, mapping network errors to GoogleUnavailable."""
        try:
            return self._jwks_client.get_signing_key_from_jwt(id_token)
        except jwt.PyJWKClientConnectionError as exc:
            raise GoogleUnavailable() from exc
        except (OSError, URLError) as exc:
            raise GoogleUnavailable() from exc
        except jwt.PyJWTError as exc:
            raise InvalidGoogleToken() from exc

    def _decode_claims(self, id_token: str, key: Any) -> dict[str, Any]:
        """Verify RS256 signature and audience via PyJWT with manual clock checks."""
        try:
            return jwt.decode(
                id_token,
                key,
                algorithms=["RS256"],
                audience=self._client_id,
                options={
                    "verify_exp": False,
                    "verify_iat": False,
                    "require": ["exp", "iat", "iss", "aud", "sub"],
                },
            )
        except jwt.PyJWTError as exc:
            raise InvalidGoogleToken() from exc

    def _validate_claims(self, claims: dict[str, Any]) -> None:
        """Validate issuer, clock-leeway timestamps, sub, email, and email_verified."""
        if claims.get("iss") not in GOOGLE_ISSUERS:
            raise InvalidGoogleToken()
        now_ts = self._clock.now().timestamp()
        exp = claims.get("exp")
        iat = claims.get("iat")
        if not isinstance(exp, int | float) or not isinstance(iat, int | float):
            raise InvalidGoogleToken()
        if exp <= now_ts - CLOCK_LEEWAY_SECONDS or iat > now_ts + CLOCK_LEEWAY_SECONDS:
            raise InvalidGoogleToken()
        sub = claims.get("sub")
        email = claims.get("email")
        if not isinstance(sub, str) or not sub.strip():
            raise InvalidGoogleToken()
        if not isinstance(email, str) or not email.strip():
            raise InvalidGoogleToken()
        if claims.get("email_verified") is not True:
            raise InvalidGoogleToken()
