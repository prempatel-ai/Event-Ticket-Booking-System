"""HTTP views for reading events."""

from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.clock import get_clock
from apps.events.selectors import upcoming_events
from apps.events.serializers import EventListParamsSerializer, EventSerializer


class EventListView(APIView):
    """Authenticated endpoint returning upcoming (or all) events."""

    def get(self, request: Request) -> Response:
        """Validate list query params and return serialized events."""
        params = EventListParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        queryset = upcoming_events(
            get_clock(),
            include_past=params.validated_data["include_past"],
        )
        return Response(EventSerializer(queryset, many=True).data)
