from django.contrib import admin

from .models import Countdown


@admin.register(Countdown)
class CountdownAdmin(admin.ModelAdmin):
    list_display = ("title", "target_datetime", "completed_at")
