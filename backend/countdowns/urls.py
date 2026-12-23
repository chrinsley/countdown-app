from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CountdownViewSet, PushSubscriptionView

router = DefaultRouter()
router.register("countdowns", CountdownViewSet, basename="countdown")

urlpatterns = [
    *router.urls,
    path("push/subscribe/", PushSubscriptionView.as_view(), name="push-subscribe"),
]
