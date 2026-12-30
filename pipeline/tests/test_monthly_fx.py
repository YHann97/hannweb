"""Unit tests for data.gov.my monthly MYR exchange rate CSV parser (P1.3a)."""

import pytest

from pipeline.monthly_fx import parse_monthly_fx_csv, to_year_month


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("2026-11-01", "2026-11"),
        ("1997-01-01", "1997-01"),
        ("2026-11", "2026-11"),
        ("2026-13-01", None),
        ("not-a-date", None),
        (None, None),
    ],
)
def test_to_year_month(raw: object, expected: str | None) -> None:
    assert to_year_month(raw) == expected


def test_parse_monthly_fx_csv_unpivots_avg_only_and_preserves_nulls() -> None:
    sample_csv = "\n".join(
        [
            "date,indicator,USD,EUR,SGD,JPY",
            "1997-01-01,avg,2.4912,,1.7724,0.0212",
            "1997-01-01,end,2.4862,,1.7664,0.020471",
            "2026-11-01,avg,4.0924,4.5310,3.1820,0.0257",
            "2026-11-01,high,4.1235,4.5793,3.1948,0.025899",
        ]
    )
    ds = parse_monthly_fx_csv(sample_csv, source_url="https://example.test/monthly.csv")
    # 2 'avg' months * 4 currencies = 8 observations ('end' and 'high' ignored)
    assert len(ds.observations) == 8

    eur_1997 = next(o for o in ds.observations if o.period == "1997-01" and o.series_id == "EUR")
    assert eur_1997.value is None

    usd_2026 = next(o for o in ds.observations if o.period == "2026-11" and o.series_id == "USD")
    assert usd_2026.value == 4.0924
    assert usd_2026.unit == "MYR per USD"


def test_parse_monthly_fx_csv_rejects_missing_required_headers() -> None:
    bad_csv = "date,USD,SGD,EUR\n2026-11-01,4.09,3.18,4.53\n"
    with pytest.raises(ValueError, match="missing required column"):
        parse_monthly_fx_csv(bad_csv)


def test_parse_monthly_fx_csv_rejects_when_no_avg_rows() -> None:
    no_avg_csv = "date,indicator,USD,SGD,EUR\n2026-11-01,end,4.09,3.18,4.53\n"
    with pytest.raises(ValueError, match="zero valid monthly 'avg'"):
        parse_monthly_fx_csv(no_avg_csv)
