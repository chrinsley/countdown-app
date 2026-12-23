from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Countdown
from .serializers import CountdownSerializer, PushSubscriptionSerializer
from .services import CountdownNotFinished, complete_countdown


class CountdownViewSet(viewsets.ModelViewSet):
    """
    Public (no login):  GET /countdowns/<id>/ and POST /countdowns/<id>/complete/
                        so a shared link works for anyone and the finish hook fires.
    Login required:     list, create, update, delete. You only ever see your own.
    """

    serializer_class = CountdownSerializer
    pagination_class = None  # plain JSON array
    PUBLIC_ACTIONS = {"retrieve", "complete"}

    def get_permissions(self):
        if self.action in self.PUBLIC_ACTIONS:
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        if self.action in self.PUBLIC_ACTIONS:
            return Countdown.objects.all()
        # Other people's countdowns simply don't exist as far as you're concerned (404).
        return Countdown.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        """Called by the browser when the timer hits zero. Idempotent."""
        self.get_object()  # 404 if missing
        try:
            countdown, _ = complete_countdown(pk)
        except CountdownNotFinished:
            return Response(
                {"detail": "This countdown has not finished yet."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(self.get_serializer(countdown).data)


class PushSubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PushSubscriptionSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Push subscription saved."}, status=status.HTTP_200_OK)
