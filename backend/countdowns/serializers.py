from django.utils import timezone
from rest_framework import serializers

from .models import Countdown


class CountdownSerializer(serializers.ModelSerializer):
    is_finished = serializers.SerializerMethodField()
    # Lets the browser correct for a wrong local clock.
    server_time = serializers.SerializerMethodField()

    class Meta:
        model = Countdown
        fields = [
            "id",
            "title",
            "description",
            "target_datetime",
            "theme",
            "created_at",
            "completed_at",
            "is_finished",
            "server_time",
        ]
        read_only_fields = ["id", "created_at", "completed_at"]

    def get_is_finished(self, obj):
        return obj.target_datetime <= timezone.now()

    def get_server_time(self, obj):
        return timezone.now()

    def validate_title(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Give the countdown a title.")
        return value

    def validate_target_datetime(self, value):
        changed = self.instance is None or value != self.instance.target_datetime
        if changed and value <= timezone.now():
            raise serializers.ValidationError("Pick a date and time in the future.")
        return value

    def update(self, instance, validated_data):
        # Moving the target re-arms the countdown.
        if "target_datetime" in validated_data and (
            validated_data["target_datetime"] != instance.target_datetime
        ):
            instance.completed_at = None
        return super().update(instance, validated_data)
