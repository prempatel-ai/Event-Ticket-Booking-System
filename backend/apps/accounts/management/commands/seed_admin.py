"""Management command to create or update the initial staff admin user."""

import os

from django.core.management.base import BaseCommand, CommandError

from apps.accounts.services import ensure_admin


class Command(BaseCommand):
    """Idempotently seed a staff admin user from CLI flags or environment."""

    help = "Create or update a staff admin user using args or ADMIN_* env vars."

    def add_arguments(self, parser) -> None:
        """Register CLI flags for email, password, and display name."""
        parser.add_argument("--email", help="Admin email (fallback: ADMIN_EMAIL).")
        parser.add_argument("--password", help="Admin password (fallback: ADMIN_PASSWORD).")
        parser.add_argument("--name", help="Admin display name (fallback: ADMIN_NAME).")

    def handle(self, *args, **options) -> None:
        """Resolve inputs, delegate to ensure_admin, and report status safely."""
        email = (options.get("email") or os.environ.get("ADMIN_EMAIL", "")).strip()
        password = options.get("password") or os.environ.get("ADMIN_PASSWORD", "")
        name = (options.get("name") or os.environ.get("ADMIN_NAME") or "Admin").strip()

        if not email:
            raise CommandError("Admin email is required via --email or ADMIN_EMAIL.")
        if not password:
            raise CommandError("Admin password is required via --password or ADMIN_PASSWORD.")

        user, created = ensure_admin(email=email, password=password, name=name)
        verb = "Created" if created else "Updated"
        self.stdout.write(f"{verb} admin {user.email}")
