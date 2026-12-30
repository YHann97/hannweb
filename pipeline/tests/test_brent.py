"""Unit tests for World Bank Brent normalisation and workbook parsing (P1.2a + P1.2b)."""

from io import BytesIO
import math
import openpyxl
import pytest

from pipeline.brent import (
    parse_brent_workbook,
    parse_nullable_float,
    parse_worldbank_period,
)


def _build_xlsx_bytes(sheet_name: str, rows: list[list[object]]) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    assert ws is not None
    ws.title = sheet_name
    for row in rows:
        ws.append(row)
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("2026M11", "2026-11"),
        ("1960M01", "1960-01"),
        ("  2026M07  ", "2026-07"),
        ("2026M13", None),
        ("2026M00", None),
        ("Updated on December 02, 2026", None),
        ("", None),
        (None, None),
        (202611, None),
    ],
)
def test_parse_worldbank_period(raw: object, expected: str | None) -> None:
    assert parse_worldbank_period(raw) == expected


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        (95.3, 95.3),
        ("95.3", 95.3),
        ("  125  ", 125.0),
        (0, 0.0),
        ("0", 0.0),
        ("…", None),
        ("...", None),
        ("", None),
        ("-", None),
        ("NA", None),
        ("n/a", None),
        (None, None),
        (True, None),
        (False, None),
        (float("nan"), None),
        (float("inf"), None),
        ("not-a-number", None),
    ],
)
def test_parse_nullable_float(raw: object, expected: float | None) -> None:
    result = parse_nullable_float(raw)
    if expected is None:
        assert result is None
    else:
        assert result is not None and math.isclose(result, expected)


def test_parse_brent_workbook_valid() -> None:
    xlsx = _build_xlsx_bytes(
        "Monthly Prices",
        [
            ["World Bank Commodity Price Data (The Pink Sheet)"],
            ["Updated on December 02, 2026"],
            [None, "Crude oil, average", "Crude oil, Brent", "Crude oil, WTI"],
            [None, "($/bbl)", "($/bbl)", "($/bbl)"],
            ["2026M10", 108.5, 125.0, 97.7],
            ["2026M11", 90.8, 95.3, 86.9],
            ["2026M12", "…", "…", "…"],
        ],
    )
    ds = parse_brent_workbook(xlsx, source_url="https://example.test/wb.xlsx")
    assert ds.source_updated_at == "December 02, 2026"
    assert len(ds.observations) == 3
    assert ds.observations[0].period == "2026-10"
    assert ds.observations[0].value == 125.0
    assert ds.observations[1].period == "2026-11"
    assert ds.observations[1].value == 95.3
    assert ds.observations[1].unit == "USD/bbl"
    assert ds.observations[2].period == "2026-12"
    assert ds.observations[2].value is None


def test_parse_brent_workbook_rejects_missing_sheet() -> None:
    xlsx = _build_xlsx_bytes("Annual Prices", [["2026M11", 95.3]])
    with pytest.raises(ValueError, match="Monthly Prices"):
        parse_brent_workbook(xlsx)


def test_parse_brent_workbook_rejects_missing_brent_column() -> None:
    xlsx = _build_xlsx_bytes(
        "Monthly Prices",
        [
            [None, "Crude oil, WTI"],
            [None, "($/bbl)"],
            ["2026M11", 86.9],
        ],
    )
    with pytest.raises(ValueError, match="Crude oil, Brent"):
        parse_brent_workbook(xlsx)


def test_parse_brent_workbook_rejects_wrong_unit() -> None:
    xlsx = _build_xlsx_bytes(
        "Monthly Prices",
        [
            [None, "Crude oil, Brent"],
            [None, "($/mt)"],
            ["2026M11", 95.3],
        ],
    )
    with pytest.raises(ValueError, match="Unexpected Brent unit"):
        parse_brent_workbook(xlsx)
