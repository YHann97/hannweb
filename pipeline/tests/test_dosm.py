"""Unit tests for OpenDOSM Transport CPI and Crude Oil IPI CSV parsers (P1.3c)."""

import pytest

from pipeline.dosm import (
    parse_crude_oil_ipi_csv,
    parse_transport_cpi_csv,
    resolve_transport_division_code,
)


def test_resolve_transport_division_code_preserves_leading_zero() -> None:
    mcoicop = "\n".join(
        [
            "digits,division,group,class,subclass,desc_en,desc_bm",
            "1,overall,-,-,-,All items,Semua item",
            "2,07,-,-,-,Transport,Pengangkutan",
            "3,07,071,-,-,Purchase of vehicles,Pembelian kenderaan",
        ]
    )
    code = resolve_transport_division_code(mcoicop)
    assert code == "07"
    assert isinstance(code, str)


def test_resolve_transport_division_code_raises_when_missing() -> None:
    mcoicop = "digits,division,desc_en\n2,01,Food & Beverages\n"
    with pytest.raises(ValueError, match="Transport"):
        resolve_transport_division_code(mcoicop)


def test_parse_transport_cpi_csv_matches_exact_leading_zero_code() -> None:
    cpi_csv = "\n".join(
        [
            "date,division,index",
            "2025-11-01,07,120.0",
            "2026-11-01,07,123.55",
            "2026-11-01,7,999.9",  # unpadded '7' must NOT match '07'
            "2026-11-01,01,150.0",
        ]
    )
    ds = parse_transport_cpi_csv(cpi_csv, division_code="07")
    assert len(ds.observations) == 2
    assert ds.observations[0].series_id == "cpi_07"
    assert ds.observations[1].period == "2026-11"
    assert ds.observations[1].value == 123.55


def test_parse_crude_oil_ipi_csv_filters_abs_and_leading_zero_061() -> None:
    ipi_csv = "\n".join(
        [
            "series,date,group,index",
            "abs,2026-10-01,061,88.4",
            "growth_yoy,2026-10-01,061,-2.1",  # must ignore non-abs
            "abs,2026-10-01,61,999.0",  # unpadded '61' must NOT match '061'
            "abs,2026-10-01,332,110.2",
        ]
    )
    ds = parse_crude_oil_ipi_csv(ipi_csv, group_code="061")
    assert len(ds.observations) == 1
    assert ds.observations[0].series_id == "ipi_061_abs"
    assert ds.observations[0].period == "2026-10"
    assert ds.observations[0].value == 88.4


def test_parse_crude_oil_ipi_csv_rejects_missing_headers() -> None:
    bad_csv = "date,group,index\n2026-10-01,061,88.4\n"
    with pytest.raises(ValueError, match="missing required column"):
        parse_crude_oil_ipi_csv(bad_csv)
