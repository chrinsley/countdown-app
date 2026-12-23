from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Countdown

User = get_user_model()


def future(**kw):
    return (timezone.now() + timedelta(**(kw or {"hours": 1}))).isoformat()


class CountdownApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user("alice", password="pw-12345678")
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

    def test_finish_action_runs_once_for_anonymous_viewers(self):
        c = Countdown.objects.create(owner=self.alice, title="D", target_datetime=timezone.now() - timedelta(seconds=5))
        with patch("countdowns.services.on_countdown_complete") as hook:
            with self.captureOnCommitCallbacks(execute=True):
                first = self.client.post(f"/api/countdowns/{c.id}/complete/")
            with self.captureOnCommitCallbacks(execute=True):
                second = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual((first.status_code, second.status_code), (200, 200))
        self.assertEqual(hook.call_count, 1)

    def test_countdown_completion_sends_plain_text_email_once(self):
        self.alice.email = "alice@example.com"
        self.alice.save(update_fields=["email"])
        c = Countdown.objects.create(
            owner=self.alice,
            title="Launch",
            target_datetime=timezone.now() - timedelta(seconds=5),
        )

        with self.settings(
            EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
            DEFAULT_FROM_EMAIL="countdown@example.com",
        ):
            mail.outbox.clear()
            with self.captureOnCommitCallbacks(execute=True):
                first = self.client.post(f"/api/countdowns/{c.id}/complete/")
            with self.captureOnCommitCallbacks(execute=True):
                second = self.client.post(f"/api/countdowns/{c.id}/complete/")

        self.assertEqual((first.status_code, second.status_code), (200, 200))
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].subject, "Your countdown has ended: Launch")
        self.assertEqual(mail.outbox[0].body, 'Your countdown "Launch" has ended.')
        self.assertEqual(mail.outbox[0].from_email, "countdown@example.com")
        self.assertEqual(mail.outbox[0].to, ["alice@example.com"])
        self.assertEqual(mail.outbox[0].content_subtype, "plain")
