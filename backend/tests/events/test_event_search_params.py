"""Unit tests for EventSearchParamsSerializer."""

from datetime import date
from decimal import Decimal

import pytest

from apps.events.constants import NAME_MAX_LENGTH, Category
from apps.events.serializers import EventSearchParamsSerializer


def test_all_params_optional_and_defaults_applied() -> None:
    """Empty query parameters are valid and default include_past to False."""
    serializer = EventSearchParamsSerializer(data={})
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data == {"include_past": False}


def test_blank_values_are_treated_as_absent() -> None:
    """Blank strings for every query param are dropped as omitted."""
    data = {
        "name": "",
        "venue": "   ",
        "category": "",
        "date_from": "",
        "date_to": "",
        "min_price": "",
        "max_price": "",
        "include_past": "",
    }
    serializer = EventSearchParamsSerializer(data=data)
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data == {"include_past": False}


def test_name_and_venue_trimmed_and_limited_to_200_chars() -> None:
    """Name and venue trim surrounding whitespace and enforce max 200 chars."""
    exact = "x" * NAME_MAX_LENGTH
    ok = EventSearchParamsSerializer(data={"name": f"  {exact}  ", "venue": "  Hall  "})
    assert ok.is_valid(), ok.errors
    assert ok.validated_data["name"] == exact
    assert ok.validated_data["venue"] == "Hall"

    too_long = "x" * (NAME_MAX_LENGTH + 1)
    bad = EventSearchParamsSerializer(data={"name": too_long, "venue": too_long})
    assert not bad.is_valid()
    assert "name" in bad.errors
    assert "venue" in bad.errors


@pytest.mark.parametrize("bad_category", ["music", "Concert", "SPORTS"])
def test_category_invalid_or_wrong_case_rejected(bad_category: str) -> None:
    """Invalid category or wrong casing fails validation on category."""
    serializer = EventSearchParamsSerializer(data={"category": bad_category})
    assert not serializer.is_valid()
    assert "category" in serializer.errors


@pytest.mark.parametrize(
    "bad_date", ["20270301", "2027-W09-1", "2027-02-30", "2027-03-01T10:00:00Z"]
)
def test_dates_must_be_strict_iso_dates(bad_date: str) -> None:
    """date_from and date_to require strict YYYY-MM-DD calendar dates."""
    serializer = EventSearchParamsSerializer(data={"date_from": bad_date, "date_to": bad_date})
    assert not serializer.is_valid()
    assert "date_from" in serializer.errors
    assert "date_to" in serializer.errors


def test_date_from_after_date_to_rejected_on_date_to() -> None:
    """Inverted date range fails on date_to with the expected message."""
    serializer = EventSearchParamsSerializer(
        data={"date_from": "2027-03-10", "date_to": "2027-03-01"}
    )
    assert not serializer.is_valid()
    assert serializer.errors["date_to"] == ["Must not be before date_from."]


def test_equal_dates_allowed() -> None:
    """Equal date_from and date_to represent a valid single-day range."""
    serializer = EventSearchParamsSerializer(
        data={"date_from": "2027-03-01", "date_to": "2027-03-01"}
    )
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["date_from"] == date(2027, 3, 1)
    assert serializer.validated_data["date_to"] == date(2027, 3, 1)


@pytest.mark.parametrize("bad_price", ["-0.01", "abc", "NaN", "Infinity", "-Infinity"])
def test_prices_negative_non_numeric_nan_infinity_rejected(bad_price: str) -> None:
    """Negative, non-numeric, NaN, and Infinity prices fail validation."""
    serializer = EventSearchParamsSerializer(data={"min_price": bad_price, "max_price": bad_price})
    assert not serializer.is_valid()
    assert "min_price" in serializer.errors
    assert "max_price" in serializer.errors


def test_prices_with_three_decimals_rejected() -> None:
    """More than two decimal places fail validation on price filters."""
    serializer = EventSearchParamsSerializer(data={"min_price": "10.123", "max_price": "20.456"})
    assert not serializer.is_valid()
    assert "min_price" in serializer.errors
    assert "max_price" in serializer.errors


def test_zero_price_allowed() -> None:
    """Zero is accepted as both min_price and max_price."""
    serializer = EventSearchParamsSerializer(data={"min_price": "0", "max_price": "0.00"})
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["min_price"] == Decimal("0.00")
    assert serializer.validated_data["max_price"] == Decimal("0.00")


def test_min_price_greater_than_max_price_rejected_on_max_price() -> None:
    """Inverted price range fails on max_price with the expected message."""
    serializer = EventSearchParamsSerializer(data={"min_price": "50.00", "max_price": "10.00"})
    assert not serializer.is_valid()
    assert serializer.errors["max_price"] == ["Must not be less than min_price."]


def test_equal_prices_allowed() -> None:
    """Equal min_price and max_price represent an exact-price filter."""
    serializer = EventSearchParamsSerializer(data={"min_price": "25.00", "max_price": "25.00"})
    assert serializer.is_valid(), serializer.errors


def test_unknown_params_ignored() -> None:
    """Unknown query parameters are ignored cleanly."""
    serializer = EventSearchParamsSerializer(data={"category": Category.SPORTS, "sort": "-price"})
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data == {
        "category": Category.SPORTS,
        "include_past": False,
    }


def test_city_trimmed_and_max_100_chars() -> None:
    """city is trimmed, allows up to 100 chars, rejects > 100, and treats blank as absent."""
    ok = EventSearchParamsSerializer(data={"city": "  Mumbai  "})
    assert ok.is_valid(), ok.errors
    assert ok.validated_data["city"] == "Mumbai"

    blank = EventSearchParamsSerializer(data={"city": "   "})
    assert blank.is_valid(), blank.errors
    assert "city" not in blank.validated_data

    too_long = EventSearchParamsSerializer(data={"city": "x" * 101})
    assert not too_long.is_valid()
    assert "city" in too_long.errors


def test_q_trimmed_and_max_200_chars() -> None:
    """q is trimmed, allows up to 200 chars, rejects > 200, and treats blank as absent."""
    ok = EventSearchParamsSerializer(data={"q": "  Indie  "})
    assert ok.is_valid(), ok.errors
    assert ok.validated_data["q"] == "Indie"

    blank = EventSearchParamsSerializer(data={"q": "   "})
    assert blank.is_valid(), blank.errors
    assert "q" not in blank.validated_data

    too_long = EventSearchParamsSerializer(data={"q": "x" * 201})
    assert not too_long.is_valid()
    assert "q" in too_long.errors
