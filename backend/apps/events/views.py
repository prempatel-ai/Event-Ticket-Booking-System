"""HTTP views for reading events."""

from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.clock import get_clock
from apps.events.selectors import search_events, upcoming_events
from apps.events.serializers import (
    EventListParamsSerializer,
    EventSearchParamsSerializer,
    EventSerializer,
)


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


class EventSearchView(APIView):
    """Authenticated endpoint for searching and filtering events."""

    def get(self, request: Request) -> Response:
        """Validate search query params and return matching serialized events."""
        params = EventSearchParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        queryset = search_events(params.validated_data, get_clock())
        return Response(EventSerializer(queryset, many=True).data)
