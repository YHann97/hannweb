"""Unit tests for data.gov.my Malaysian retail fuel CSV parser (P1.3b)."""

import pytest

from pipeline.fuel import parse_fuel_csv


def test_parse_fuel_csv_keeps_levels_only_and_preserves_pre_scheme_nulls() -> None:
    sample_csv = "\n".join(
        [
            "series_type,date,ron95,ron97,diesel,diesel_eastmsia,ron95_budi95",
            "level,2017-03-30,2.13,2.41,2.11,2.11,",
            "level,2026-12-17,3.37,3.70,4.22,4.22,1.99",
            "change_weekly,2026-12-17,-0.05,-0.05,-0.15,-0.15,0.0",
        ]
    )
    ds = parse_fuel_csv(sample_csv, source_url="https://example.test/fuelprice.csv")
    # 2 'level' dates * 5 columns = 10 rows (change_weekly ignored)
    assert len(ds.observations) == 10

    budi_2017 = next(
        o for o in ds.observations if o.period == "2017-03-30" and o.series_id == "ron95_budi95"
    )
    assert budi_2017.value is None
    assert budi_2017.scheme == "BUDI95 eligible"

    budi_2026 = next(
        o for o in ds.observations if o.period == "2026-12-17" and o.series_id == "ron95_budi95"
    )
    assert budi_2026.value == 1.99

    east_2026 = next(
        o for o in ds.observations if o.period == "2026-12-17" and o.series_id == "diesel_eastmsia"
    )
    assert east_2026.region == "Sabah, Sarawak & Labuan"


def test_parse_fuel_csv_rejects_missing_required_headers() -> None:
    bad_csv = "date,ron95,ron97,diesel\n2026-12-17,3.37,3.70,4.22\n"
    with pytest.raises(ValueError, match="missing required column"):
        parse_fuel_csv(bad_csv)


def test_parse_fuel_csv_rejects_when_no_level_rows() -> None:
    deltas_only = "series_type,date,ron95,ron97,diesel\nchange_weekly,2026-12-17,-0.05,-0.05,-0.15\n"
    with pytest.raises(ValueError, match="zero valid 'level'"):
        parse_fuel_csv(deltas_only)
