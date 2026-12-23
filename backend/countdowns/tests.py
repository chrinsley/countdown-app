import json
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from .actions import on_countdown_complete, send_push_notification
from .models import Countdown, PushSubscription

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

    def test_push_subscription_requires_authentication(self):
        response = self.client.post(
            "/api/push/subscribe/",
            {
                "endpoint": "https://push.example.test/subscription/1",
                "keys": {"p256dh": "public-key", "auth": "auth-secret"},
            },
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_push_subscription_is_saved_to_authenticated_user_and_updated_by_endpoint(self):
        payload = {
            "endpoint": "https://push.example.test/subscription/1",
            "keys": {"p256dh": "public-key", "auth": "auth-secret"},
        }
        self.login(self.alice)
        first = self.client.post("/api/push/subscribe/", payload, format="json")
        self.assertEqual(first.status_code, 200)

        payload["keys"]["auth"] = "new-auth-secret"
        self.login(self.bob)
        second = self.client.post("/api/push/subscribe/", payload, format="json")

        self.assertEqual(second.status_code, 200)
        subscription = PushSubscription.objects.get(endpoint=payload["endpoint"])
        self.assertEqual(PushSubscription.objects.count(), 1)
        self.assertEqual(subscription.user, self.bob)
        self.assertEqual(subscription.auth, "new-auth-secret")

    @patch("countdowns.actions.send_push_notification")
    def test_countdown_completion_sends_push_to_each_owner_subscription(self, send_push):
        c = Countdown.objects.create(
            owner=self.alice,
            title="Launch",
            target_datetime=timezone.now() - timedelta(seconds=5),
        )
        first = PushSubscription.objects.create(
            user=self.alice,
            endpoint="https://push.example.test/subscription/1",
            p256dh="public-key-1",
            auth="auth-secret-1",
        )
        second = PushSubscription.objects.create(
            user=self.alice,
            endpoint="https://push.example.test/subscription/2",
            p256dh="public-key-2",
            auth="auth-secret-2",
        )

        on_countdown_complete(c)

        self.assertEqual(send_push.call_count, 2)
        send_push.assert_any_call(
            first,
            "Countdown finished!",
            'Your countdown "Launch" has ended.',
        )
        send_push.assert_any_call(
            second,
            "Countdown finished!",
            'Your countdown "Launch" has ended.',
        )

    @patch("countdowns.actions.webpush")
    def test_push_sender_uses_subscription_keys_and_vapid_configuration(self, webpush):
        subscription = PushSubscription.objects.create(
            user=self.alice,
            endpoint="https://push.example.test/subscription/1",
            p256dh="public-key",
            auth="auth-secret",
        )

        with self.settings(
            VAPID_PRIVATE_KEY="private-key",
            VAPID_SUBJECT="mailto:admin@example.com",
        ):
            sent = send_push_notification(subscription, "Finished", "It ended.")

        self.assertTrue(sent)
        kwargs = webpush.call_args.kwargs
        self.assertEqual(
            kwargs["subscription_info"],
            {
                "endpoint": subscription.endpoint,
                "keys": {"p256dh": "public-key", "auth": "auth-secret"},
            },
        )
        self.assertEqual(
            json.loads(kwargs["data"]),
            {"title": "Finished", "body": "It ended.", "url": "/"},
        )
        self.assertEqual(kwargs["vapid_private_key"], "private-key")
        self.assertEqual(kwargs["vapid_claims"], {"sub": "mailto:admin@example.com"})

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
