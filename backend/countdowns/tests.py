from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Countdown


class CountdownApiTests(APITestCase):
    def test_create_and_list_without_auth(self):
        target = (timezone.now() + timedelta(hours=1)).isoformat()
        res = self.client.post(
            "/api/countdowns/", {"title": "Launch", "target_datetime": target}, format="json"
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(len(self.client.get("/api/countdowns/").json()), 1)

    def test_rejects_past_target(self):
        target = (timezone.now() - timedelta(minutes=1)).isoformat()
        res = self.client.post(
            "/api/countdowns/", {"title": "Late", "target_datetime": target}, format="json"
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("target_datetime", res.json())

    def test_complete_before_finish_is_409(self):
        c = Countdown.objects.create(
            title="Future", target_datetime=timezone.now() + timedelta(hours=1)
        )
        res = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual(res.status_code, 409)

    def test_finish_action_runs_once(self):
        c = Countdown.objects.create(
            title="Done", target_datetime=timezone.now() - timedelta(seconds=5)
        )
        with patch("countdowns.services.on_countdown_complete") as hook:
            with self.captureOnCommitCallbacks(execute=True):
                first = self.client.post(f"/api/countdowns/{c.id}/complete/")
            with self.captureOnCommitCallbacks(execute=True):
                second = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(hook.call_count, 1)
