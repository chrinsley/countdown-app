from django.urls import path
from rest_framework.routers import DefaultRouter

from .auth_views import SignInView, SignUpView, TokenRefreshCookieView, SignOutView
from .views import CountdownViewSet

router = DefaultRouter()
router.register("countdowns", CountdownViewSet, basename="countdown")

urlpatterns = [
    *router.urls,
    path("auth/signup/", SignUpView.as_view(), name="signup"),
    path("auth/signin/", SignInView.as_view(), name="signin"),
    path("auth/refresh/", TokenRefreshCookieView.as_view(), name="token_refresh"),
    path("auth/logout/", SignOutView.as_view(), name="signout"),
]
