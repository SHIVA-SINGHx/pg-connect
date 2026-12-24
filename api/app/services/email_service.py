"""Email delivery for account verification."""

from email.message import EmailMessage
from html import escape

import aiosmtplib

from app.core.config import get_settings


def email_delivery_configured() -> bool:
    settings = get_settings()
    return bool(
        settings.email_smtp_host
        and settings.email_smtp_username
        and settings.email_smtp_password
        and settings.email_from_address
    )


async def send_verification_email(email: str, name: str, token: str) -> None:
    settings = get_settings()
    verification_url = (
        f"{settings.frontend_url.rstrip('/')}/auth/verify-email"
        f"?token={token}"
    )
    safe_name = escape(name)
    message = EmailMessage()
    message["From"] = settings.email_from_address
    message["To"] = email
    message["Subject"] = "Verify your PGConnect email"
    message.set_content(
        f"Hi {name},\n\nVerify your email address by opening this link:\n"
        f"{verification_url}\n\nThis link expires in 60 minutes."
    )
    message.add_alternative(
        f"<p>Hi {safe_name},</p><p>Verify your email address:</p>"
        f'<p><a href="{escape(verification_url, quote=True)}">Verify email</a></p>'
        "<p>This link expires in 60 minutes.</p>",
        subtype="html",
    )
    await aiosmtplib.send(
        message,
        hostname=settings.email_smtp_host,
        port=settings.email_smtp_port,
        username=settings.email_smtp_username,
        password=settings.email_smtp_password,
        start_tls=settings.email_smtp_start_tls,
        use_tls=settings.email_smtp_use_tls,
    )
