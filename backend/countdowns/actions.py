import logging

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def on_countdown_complete(countdown):

    logger.info(
        "Countdown finished: %s (%s)",
        countdown.title,
        countdown.id
    )

    if not countdown.owner or not countdown.owner.email:
        logger.warning(
            "Cannot email countdown %s: owner has no email.",
            countdown.id
        )
        return

    recipient = countdown.owner.email

    logger.info("Preparing to send email to: %s", recipient)

    try:
        result = send_mail(
            subject=f"Your countdown has ended: {countdown.title}",
            message=f'Your countdown "{countdown.title}" has ended.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )

        logger.info("Django send_mail returned: %s", result)

        if result == 1:
            logger.info("SMTP accepted email for %s", recipient)
        else:
            logger.warning("No email was sent to %s", recipient)

    except Exception:
        logger.exception(
            "EMAIL ERROR: Could not send countdown email for %s",
            countdown.id
        )