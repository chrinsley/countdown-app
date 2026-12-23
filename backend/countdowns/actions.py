import logging

from django.conf import settings
from django.core.mail import send_mail
from django.core.exceptions import ImproperlyConfigured

logger = logging.getLogger(__name__)


def on_countdown_complete(countdown):
    logger.info("Countdown finished: %s (%s)", countdown.title, countdown.id)
    if countdown.owner is None or not countdown.owner.email:
        logger.warning("No email recipient for countdown %s", countdown.id)
        return

    if not settings.EMAIL_HOST_USER or not settings.EMAIL_HOST_PASSWORD:
        raise ImproperlyConfigured(
            "Set EMAIL_HOST_USER and EMAIL_HOST_PASSWORD to send countdown emails."
        )

    sent = send_mail(
        subject=f"Countdown finished: {countdown.title}",
        message=(
            f"Your countdown, \"{countdown.title}\", has finished.\n\n"
            "Thanks for using Countdown."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[countdown.owner.email],
    )
    if sent != 1:
        raise RuntimeError(f"Could not send completion email for countdown {countdown.id}.")
