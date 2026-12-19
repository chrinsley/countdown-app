from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Countdown
from .serializers import CountdownSerializer
from .services import CountdownNotFinished, complete_countdown


class CountdownViewSet(viewsets.ModelViewSet):
    serializer_class = CountdownSerializer
    pagination_class = None  # plain JSON array

    def get_queryset(self):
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
