import uuid

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models


class Countdown(models.Model):
    # Public countdown links use UUIDs that are difficult to guess.
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Null only for countdowns created before accounts existed; assign them in /admin.
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="countdowns",
    )
    title = models.CharField(max_length=120)
    description = models.TextField(blank=True, max_length=500)
    target_datetime = models.DateTimeField()
    # Slug of a visual theme. The theme catalogue lives in the frontend
    # (frontend/lib/themes.ts), so adding a theme needs no backend change.
    # Unknown slugs fall back to "classic" in the UI.
    theme = models.CharField(
        max_length=30,
        default="classic",
        validators=[RegexValidator(r"^[a-z0-9-]+$", "Use lowercase letters, digits and dashes.")],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    # Set exactly once, when the finish action has run.
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["target_datetime"]

    def __str__(self):
        return self.title


class PushSubscription(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="push_subscriptions",
    )
    endpoint = models.URLField(max_length=2048, unique=True)
    p256dh = models.CharField(max_length=255)
    auth = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Push subscription for {self.user}"
