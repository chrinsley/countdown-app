from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Countdown

User = get_user_model()


def future(**kw):
    return (timezone.now() + timedelta(**(kw or {"hours": 1}))).isoformat()


class CountdownApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(
            "alice", email="alice@example.com", password="pw-12345678"
        )
        self.bob = User.objects.create_user("bob", password="pw-12345678")

    def login(self, user):
        self.client.force_authenticate(user)

    def test_list_and_create_require_login(self):
        self.assertEqual(self.client.get("/api/countdowns/").status_code, 401)
        res = self.client.post("/api/countdowns/", {"title": "x", "target_datetime": future()}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_create_sets_owner_and_list_is_private(self):
        self.login(self.alice)
        res = self.client.post("/api/countdowns/", {"title": "Mine", "target_datetime": future()}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Countdown.objects.get().owner, self.alice)
        self.assertEqual(len(self.client.get("/api/countdowns/").json()), 1)
        self.login(self.bob)
        self.assertEqual(self.client.get("/api/countdowns/").json(), [])

    def test_cannot_edit_or_delete_someone_elses(self):
        c = Countdown.objects.create(owner=self.alice, title="A", target_datetime=timezone.now() + timedelta(hours=1))
        self.login(self.bob)
        self.assertEqual(self.client.delete(f"/api/countdowns/{c.id}/").status_code, 404)
        self.assertEqual(self.client.patch(f"/api/countdowns/{c.id}/", {"title": "hax"}, format="json").status_code, 404)
        self.assertTrue(Countdown.objects.filter(pk=c.pk).exists())

    def test_shared_link_is_public(self):
        c = Countdown.objects.create(owner=self.alice, title="A", target_datetime=timezone.now() + timedelta(hours=1))
        self.assertEqual(self.client.get(f"/api/countdowns/{c.id}/").status_code, 200)

    def test_rejects_past_target(self):
        self.login(self.alice)
        res = self.client.post("/api/countdowns/", {"title": "Late", "target_datetime": future(minutes=-1)}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_complete_before_finish_is_409(self):
        c = Countdown.objects.create(owner=self.alice, title="F", target_datetime=timezone.now() + timedelta(hours=1))
        self.assertEqual(self.client.post(f"/api/countdowns/{c.id}/complete/").status_code, 409)

    @override_settings(EMAIL_HOST_USER="sender@example.com", EMAIL_HOST_PASSWORD="test-password")
    def test_finish_action_runs_once_for_anonymous_viewers(self):
        c = Countdown.objects.create(owner=self.alice, title="D", target_datetime=timezone.now() - timedelta(seconds=5))
        with patch("countdowns.actions.send_mail") as send_mail:
            with self.captureOnCommitCallbacks(execute=True):
                first = self.client.post(f"/api/countdowns/{c.id}/complete/")
            with self.captureOnCommitCallbacks(execute=True):
                second = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual((first.status_code, second.status_code), (200, 200))
        self.assertEqual(send_mail.call_count, 1)
        self.assertEqual(send_mail.call_args.kwargs["recipient_list"], ["alice@example.com"])
        message = send_mail.call_args.kwargs["message"]
        self.assertIn("Hello alice,", message)
        self.assertIn('"D"', message)
        self.assertIn("The wait is over.", message)

    @override_settings(EMAIL_HOST_USER="sender@example.com", EMAIL_HOST_PASSWORD="test-password")
    def test_completion_email_uses_countdown_theme(self):
        c = Countdown.objects.create(
            owner=self.alice,
            title="Launch day",
            theme="space",
            target_datetime=timezone.now() - timedelta(seconds=5),
        )
        with patch("countdowns.actions.send_mail") as send_mail:
            with self.captureOnCommitCallbacks(execute=True):
                response = self.client.post(f"/api/countdowns/{c.id}/complete/")

        self.assertEqual(response.status_code, 200)
        email = send_mail.call_args.kwargs
        self.assertEqual(email["subject"], "Prepare for liftoff: Launch day")
        self.assertIn("Hello alice,", email["message"])
        self.assertIn("cleared for launch", email["message"])
