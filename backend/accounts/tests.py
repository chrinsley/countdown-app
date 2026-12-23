from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

User = get_user_model()


class AuthFlowTests(APITestCase):
    def setUp(self):
        cache.clear()

    def register(self, username="alice", password="a-good-pass-123", email="alice@example.com"):
        return self.client.post(
            "/api/auth/register/",
            {"username": username, "email": email, "password": password},
            format="json",
        )

    def login(self, username="alice", password="a-good-pass-123"):
        return self.client.post("/api/auth/login/", {"username": username, "password": password}, format="json")

    def test_register_login_me(self):
        self.assertEqual(self.register().status_code, 201)
        res = self.login()
        self.assertEqual(res.status_code, 200)
        self.assertIn("access", res.json())
        self.assertIn("refresh", res.json())
        me = self.client.get("/api/auth/me/", HTTP_AUTHORIZATION=f"Bearer {res.json()['access']}")
        self.assertEqual(me.json()["username"], "alice")

    def test_password_is_hashed_and_never_returned(self):
        res = self.register()
        self.assertNotIn("password", res.json())
        self.assertNotEqual(User.objects.get().password, "a-good-pass-123")

    def test_registration_requires_and_saves_email(self):
        missing_email = self.client.post(
            "/api/auth/register/",
            {"username": "alice", "password": "a-good-pass-123"},
            format="json",
        )
        self.assertEqual(missing_email.status_code, 400)

        res = self.register()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(User.objects.get(username="alice").email, "alice@example.com")
        self.assertEqual(res.json()["email"], "alice@example.com")

    def test_weak_password_rejected(self):
        self.assertEqual(self.register(password="12345678").status_code, 400)

    def test_duplicate_username_rejected(self):
        self.register()
        self.assertEqual(self.register().status_code, 400)

    def test_wrong_password_is_401(self):
        self.register()
        self.assertEqual(self.login(password="nope-nope-nope").status_code, 401)

    def test_me_requires_token(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_logout_revokes_refresh_token(self):
        self.register()
        tokens = self.login().json()
        self.assertEqual(self.client.post("/api/auth/logout/", {"refresh": tokens["refresh"]}, format="json").status_code, 205)
        reuse = self.client.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(reuse.status_code, 401)

    def test_refresh_rotates_and_old_token_dies(self):
        self.register()
        tokens = self.login().json()
        first = self.client.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(first.status_code, 200)
        self.assertIn("refresh", first.json())
        again = self.client.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(again.status_code, 401)

    def test_logout_without_token_is_400(self):
        self.assertEqual(self.client.post("/api/auth/logout/", {}, format="json").status_code, 400)
