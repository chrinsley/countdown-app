from django.core.management.base import BaseCommand
from django.utils import timezone

from countdowns.models import Countdown
from countdowns.services import complete_countdown


class Command(BaseCommand):
    help = "Complete every finished countdown and run its finish action once."

    def handle(self, *args, **options):
        due = Countdown.objects.filter(
            completed_at__isnull=True, target_datetime__lte=timezone.now()
        )
        count = 0
        for countdown in due:
            _, just_completed = complete_countdown(countdown.pk)
            count += int(just_completed)
        self.stdout.write(self.style.SUCCESS(f"Completed {count} countdown(s)."))
