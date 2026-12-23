"""
>>> YOUR SERVER-SIDE "COUNTDOWN FINISHED" CODE GOES HERE <<<

`on_countdown_complete` runs exactly once per countdown, the first time the
finish is recorded (see services.complete_countdown). It is safe to put
side effects here: send an email, call a webhook, post to Slack, etc.

It is triggered by either:
  * a visitor's browser reaching zero (POST /api/countdowns/<id>/complete/), or
  * the `process_countdowns` management command (run it from cron/a scheduler
    so actions fire even when nobody has the page open).
"""
import logging
from dotenv import load_dotenv
from django.conf import settings
from django.core.mail import send_mail
import os

logger = logging.getLogger(__name__)
load_dotenv()

def on_countdown_complete(countdown):
    logger.info("Countdown finished: %s (%s)", countdown.title, countdown.id)
    if not countdown.owner or not countdown.owner.email:
        logger.warning("Cannot email countdown %s: its owner has no email address.", countdown.id)
        return

    logger.info({countdown.owner.email})
    send_mail(
        subject=f"Your countdown has ended: {countdown.title}",
        message=f'Your countdown "{countdown.title}" has ended.',
        from_email=os.environ.get("DEFAULT_FROM_EMAIL"),
        recipient_list=[countdown.owner.email],
        fail_silently=False,
    )
    logger.info("execute")
