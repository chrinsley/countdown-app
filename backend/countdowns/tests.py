from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.test import APITestCase

from .models import Countdown


class CountdownApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="owner@example.com", email="owner@example.com", password="StrongPass123!"
        )
        self.access_token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access_token}")

    def test_create_and_list_without_auth(self):
        target = (timezone.now() + timedelta(hours=1)).isoformat()
        res = self.client.post(
            "/api/countdowns/", {"title": "Launch", "target_datetime": target}, format="json"
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(len(self.client.get("/api/countdowns/").json()), 1)

    def test_countdowns_require_authentication(self):
        from rest_framework.test import APIClient

        self.assertEqual(APIClient().get("/api/countdowns/").status_code, 401)

    def test_user_cannot_access_another_users_countdown(self):
        other = get_user_model().objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass123!",
        )
        countdown = Countdown.objects.create(
            owner=other,
            title="Private",
            target_datetime=timezone.now() + timedelta(hours=1),
        )

        self.assertEqual(len(self.client.get("/api/countdowns/").json()), 0)
        self.assertEqual(self.client.get(f"/api/countdowns/{countdown.id}/").status_code, 404)
        self.assertEqual(self.client.delete(f"/api/countdowns/{countdown.id}/").status_code, 404)

    def test_signup_signin_and_refresh_cookie(self):
        from rest_framework.test import APIClient

        client = APIClient()
        signup = client.post(
            "/api/auth/signup/",
            {"email": "new@example.com", "password": "SecurePassword#123"},
            format="json",
        )
        self.assertEqual(signup.status_code, 200)
        self.assertEqual(signup.json()["user"]["email"], "new@example.com")
        self.assertTrue(signup.cookies["countdown_refresh"]["httponly"])

        signin = client.post(
            "/api/auth/signin/",
            {"email": "new@example.com", "password": "SecurePassword#123"},
            format="json",
        )
        self.assertEqual(signin.status_code, 200)
        self.assertNotIn("refresh", signin.json())

        refreshed = client.post("/api/auth/refresh/", {}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.json())
        self.assertEqual(refreshed.json()["user"]["email"], "new@example.com")
        self.assertNotEqual(
            signin.cookies["countdown_refresh"].value,
            refreshed.cookies["countdown_refresh"].value,
        )

        signed_out = client.post("/api/auth/logout/")
        self.assertEqual(signed_out.status_code, 204)

    def test_rejects_past_target(self):
        target = (timezone.now() - timedelta(minutes=1)).isoformat()
        res = self.client.post(
            "/api/countdowns/", {"title": "Late", "target_datetime": target}, format="json"
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("target_datetime", res.json())

    def test_complete_before_finish_is_409(self):
        c = Countdown.objects.create(
            owner=self.user,
            title="Future",
            target_datetime=timezone.now() + timedelta(hours=1),
        )
        res = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual(res.status_code, 409)

    def test_finish_action_runs_once(self):
        c = Countdown.objects.create(
            owner=self.user,
            title="Done",
            target_datetime=timezone.now() - timedelta(seconds=5),
        )
        with patch("countdowns.services.on_countdown_complete") as hook:
            with self.captureOnCommitCallbacks(execute=True):
                first = self.client.post(f"/api/countdowns/{c.id}/complete/")
            with self.captureOnCommitCallbacks(execute=True):
                second = self.client.post(f"/api/countdowns/{c.id}/complete/")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(hook.call_count, 1)
