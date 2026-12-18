from django.db import transaction
from django.utils import timezone

from .actions import on_countdown_complete
from .models import Countdown


class CountdownNotFinished(Exception):
    pass


def complete_countdown(pk):
    """
    Mark a countdown as completed and run the finish action once.

    Returns (countdown, just_completed). Calling it again for a countdown that
    is already completed is a no-op, so the action never runs twice.
    Raises CountdownNotFinished if the target time is still in the future.
    """
    with transaction.atomic():
        countdown = Countdown.objects.select_for_update().get(pk=pk)
        if countdown.completed_at is not None:
            return countdown, False
        now = timezone.now()
        if countdown.target_datetime > now:
            raise CountdownNotFinished()
        countdown.completed_at = now
        countdown.save(update_fields=["completed_at"])
        # Runs after the transaction commits, so the action only fires for a
        # completion that was really saved.
        transaction.on_commit(lambda: on_countdown_complete(countdown))
    return countdown, True
