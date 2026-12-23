import logging

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import send_mail

logger = logging.getLogger(__name__)

THEME_EMAIL_COPY = {
    "classic": (
        "Your moment has arrived",
        "The wait is over. Enjoy what comes next, one moment at a time.",
    ),
    "love": (
        "A moment made for love",
        "May this long-awaited moment bring you closer to the people and things you love.",
    ),
    "wedding": (
        "The big day is here",
        "May the day ahead be filled with joy, happy memories, and a lifetime of love.",
    ),
    "birthday": (
        "Make a wish",
        "Your special moment is here. Celebrate big and make this a birthday to remember.",
    ),
    "newyear": (
        "A fresh chapter begins",
        "The new year is here. May it bring bright beginnings and wonderful moments.",
    ),
    "christmas": (
        "A little Christmas magic",
        "The moment is here. Wishing you warmth, joy, and a little holiday magic.",
    ),
    "winter": (
        "Winter has arrived",
        "The season is here. Take in the quiet beauty and make this moment your own.",
    ),
    "halloween": (
        "The spooky moment is here",
        "Your countdown has vanished into the night. Enjoy the treats, thrills, and a little mischief.",
    ),
    "summer": (
        "Your summer moment is here",
        "The sunshine is calling. Step into the season and make some unforgettable memories.",
    ),
    "ocean": (
        "Time to dive in",
        "Your moment has arrived. Take a deep breath, follow the tide, and see where it leads.",
    ),
    "sunset": (
        "Golden hour is here",
        "The horizon is glowing and your moment has arrived. Pause, take it in, and enjoy.",
    ),
    "forest": (
        "A new path is waiting",
        "Your moment has arrived. Step outside, find your path, and enjoy the journey ahead.",
    ),
    "space": (
        "Prepare for liftoff",
        "The countdown is complete. Your next adventure is cleared for launch—reach for the stars.",
    ),
    "blossom": (
        "A new season is blooming",
        "Your moment has arrived. May it bring fresh beginnings and room to grow.",
    ),
    "autumn": (
        "The season has turned",
        "Your autumn moment is here. Take in the golden colors and enjoy the change of pace.",
    ),
    "baby": (
        "A little one is on the way",
        "This special moment is here. Wishing you and your family so much joy in the days ahead.",
    ),
    "graduation": (
        "You made it",
        "Your milestone is here. Be proud of how far you've come and excited for everything ahead.",
    ),
    "neon": (
        "It's party time",
        "The lights are on and your moment is here. Turn up the celebration and enjoy every second.",
    ),
    "calm": (
        "Take a breath",
        "The moment you've been waiting for is here. Pause, breathe, and meet it at your own pace.",
    ),
    "diwali": (
        "Let the light shine",
        "Your Diwali moment is here. May it bring light, joy, and new hope to the days ahead.",
    ),
    "eid": (
        "A joyful moment is here",
        "May this special occasion bring peace, happiness, and precious time with those you love.",
    ),
}


def on_countdown_complete(countdown):
    logger.info("Countdown finished: %s (%s)", countdown.title, countdown.id)
    if countdown.owner is None or not countdown.owner.email:
        logger.warning("No email recipient for countdown %s", countdown.id)
        return

    if not settings.EMAIL_HOST_USER or not settings.EMAIL_HOST_PASSWORD:
        raise ImproperlyConfigured(
            "Set EMAIL_HOST_USER and EMAIL_HOST_PASSWORD to send countdown emails."
        )

    headline, themed_message = THEME_EMAIL_COPY.get(
        countdown.theme,
        THEME_EMAIL_COPY["classic"],
    )
    name = countdown.owner.get_full_name().strip() or countdown.owner.username
    sent = send_mail(
        subject=f"{headline}: {countdown.title}",
        message=(
            f"Hello {name},\n\n"
            f"{headline}!\n\n"
            f'Your countdown, "{countdown.title}", has reached zero.\n\n'
            f"{themed_message}\n\n"
            "Enjoy every second of what comes next.\n\n"
            "— Countdown"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[countdown.owner.email],
    )
    if sent != 1:
        raise RuntimeError(f"Could not send completion email for countdown {countdown.id}.")
