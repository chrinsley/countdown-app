"""
>>> YOUR SERVER-SIDE "COUNTDOWN FINISHED" CODE GOES HERE <<<

`on_countdown_complete` runs exactly once per countdown, the first time the
finish is recorded (see services.complete_countdown). It is safe to put
side effects here: send a push notification or email, call a webhook, etc.

It is triggered by either:
  * a visitor's browser reaching zero (POST /api/countdowns/<id>/complete/), or
  * the `process_countdowns` management command (run it from cron/a scheduler
    so actions fire even when nobody has the page open).
"""
import json
import logging

from django.conf import settings
from pywebpush import WebPushException, webpush

logger = logging.getLogger(__name__)


def send_push_notification(subscription, title, body):
    if not settings.VAPID_PRIVATE_KEY or not settings.VAPID_SUBJECT:
        logger.error("Push notifications require VAPID_PRIVATE_KEY and VAPID_SUBJECT.")
        return False

    subscription_info = {
        "endpoint": subscription.endpoint,
        "keys": {
            "p256dh": subscription.p256dh,
            "auth": subscription.auth,
        },
    }
    try:
        webpush(
            subscription_info=subscription_info,
            data=json.dumps({"title": title, "body": body, "url": "/"}),
            vapid_private_key=settings.VAPID_PRIVATE_KEY,
            vapid_claims={"sub": settings.VAPID_SUBJECT},
        )
    except WebPushException as error:
        logger.error("Push notification failed for subscription %s: %s", subscription.pk, error)
        response = getattr(error, "response", None)
        if response is not None and response.status_code in (404, 410):
            subscription.delete()
        return False
    return True


def on_countdown_complete(countdown):
    logger.info("Countdown finished: %s (%s)", countdown.title, countdown.id)
    if countdown.owner:
        for subscription in countdown.owner.push_subscriptions.all():
            send_push_notification(
                subscription,
                "Countdown finished!",
                f'Your countdown "{countdown.title}" has ended.',
            )

    if not countdown.owner or not countdown.owner.email:
        logger.warning("Cannot email countdown %s: its owner has no email address.", countdown.id)
        return


