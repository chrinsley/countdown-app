"""Server-side actions for a countdown that has finished."""
import logging

logger = logging.getLogger(__name__)


def on_countdown_complete(countdown):
    logger.info("Countdown finished: %s (%s)", countdown.title, countdown.id)
    if not countdown.owner or not countdown.owner.email:
        logger.warning("Cannot email countdown %s: its owner has no email address.", countdown.id)
        return


