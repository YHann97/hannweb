"""C2 correctness tests: idempotency, revisions, pre-commit safety, fuel day-weighting, arithmetic."""

from __future__ import annotations

import calendar
from contextlib import contextmanager
from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Any

import pytest

from pipeline.load_pg import (
    DatasetMeta,
    ObservationRow,
    load_dataset_into_pg,
    record_failed_run,
    validate_dataset_rows,
)


class _InMemoryPgTable:
    """Minimal in-memory PostgreSQL table simulator for isolated idempotency & revision tests."""

    def __init__(self) -> None:
        self.observations: dict[tuple[str, str, str], float | None] = {}
        self.runs: list[tuple[str, str]] = []
        self._tx_snapshot: dict[tuple[str, str, str], float | None] | None = None

    def cursor(self) -> Any:
        parent = self

        class _Cur:
            def __enter__(self) -> Any:
                return self

            def __exit__(self, *args: object) -> None:
                return None

            def execute(self, sql: str, params: Any = None) -> None:
                if "INSERT INTO ingestion_runs" in sql:
                    parent.runs.append((params[0], params[3]))

            def executemany(self, sql: str, params_seq: list[Any]) -> None:
                if "INSERT INTO observations" in sql:
                    for p in params_seq:
                        key = (p[0], p[1], p[2])
                        parent.observations[key] = p[3]

        return _Cur()

    @contextmanager
    def transaction(self):
        self._tx_snapshot = dict(self.observations)
        try:
            yield
        except Exception:
            self.observations = self._tx_snapshot
            raise


def _day_weighted_monthly_fuel(
    points: list[tuple[date, float]],
) -> dict[str, tuple[Decimal, int, bool]]:
    """Reference implementation matching v_fuel_monthly_day_weighted in 002_analytics_views.sql.

    Returns { 'YYYY-MM': (weighted_avg_3dp, covered_days, is_complete_month) }.
    """
    pts = sorted(points, key=lambda x: x[0])
    if not pts:
        return {}

    first_d, last_d = pts[0][0], pts[-1][0]
    y, m = first_d.year, first_d.month
    out: dict[str, tuple[Decimal, int, bool]] = {}

    while (y, m) <= (last_d.year, last_d.month):
        days_in_month = calendar.monthrange(y, m)[1]
        month_start = date(y, m, 1)
        next_month = date(y + 1, 1, 1) if m == 12 else date(y, m + 1, 1)

        # Carry prior effective price across month boundary
        active_price: float | None = None
        for d, val in pts:
            if d <= month_start:
                active_price = val
            else:
                break

        in_month = [(d, val) for d, val in pts if month_start < d < next_month]
        cursor = month_start
        weighted_sum = Decimal("0")
        covered = 0

        for d, val in in_month:
            if active_price is not None:
                span = (d - cursor).days
                weighted_sum += Decimal(str(active_price)) * span
                covered += span
            active_price = val
            cursor = d

        if active_price is not None:
            remaining = (next_month - cursor).days
            weighted_sum += Decimal(str(active_price)) * remaining
            covered += remaining

        if covered > 0:
            avg = (weighted_sum / Decimal(covered)).quantize(
                Decimal("0.001"), rounding=ROUND_HALF_UP
            )
            out[f"{y:04d}-{m:02d}"] = (avg, covered, covered == days_in_month)

        m += 1
        if m == 13:
            y, m = y + 1, 1

    return out


def test_idempotency_and_single_record_revision() -> None:
    db = _InMemoryPgTable()
    meta = DatasetMeta("worldbank_brent", "Brent", "https://example.test", "World Bank")
    batch_1 = [
        ObservationRow("worldbank_brent", "brent_usd", "2026-10", 125.0, "USD/bbl", "monthly"),
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.0, "USD/bbl", "monthly"),
    ]
    load_dataset_into_pg(db, meta, batch_1, "Dec 2026")
    load_dataset_into_pg(db, meta, batch_1, "Dec 2026")  # identical repeat
    assert len(db.observations) == 2  # zero duplicate keys
    assert len(db.runs) == 2

    # Revise only 2026-11 (95.0 -> 95.3); 2026-10 must remain untouched
    batch_2 = [
        ObservationRow("worldbank_brent", "brent_usd", "2026-10", 125.0, "USD/bbl", "monthly"),
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.3, "USD/bbl", "monthly"),
    ]
    load_dataset_into_pg(db, meta, batch_2, "Dec 2026")
    assert len(db.observations) == 2
    assert db.observations[("worldbank_brent", "brent_usd", "2026-10")] == 125.0
    assert db.observations[("worldbank_brent", "brent_usd", "2026-11")] == 95.3
    assert len(db.runs) == 3


def test_invalid_fixture_fails_pre_commit_and_preserves_prior_valid_data() -> None:
    db = _InMemoryPgTable()
    meta = DatasetMeta("worldbank_brent", "Brent", "https://example.test", "World Bank")
    valid = [ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.3, "USD/bbl", "monthly")]
    load_dataset_into_pg(db, meta, valid, "Dec 2026")

    bad = [ObservationRow("worldbank_brent", "brent_usd", "2026-11", -5.0, "USD/bbl", "monthly")]
    with pytest.raises(ValueError, match="Negative value"):
        load_dataset_into_pg(db, meta, bad, "Dec 2026")

    record_failed_run(db, meta, datetime.now(timezone.utc), "Negative value rejected")
    # Prior valid observation remains untouched!
    assert db.observations[("worldbank_brent", "brent_usd", "2026-11")] == 95.3
    assert db.runs[-1] == ("worldbank_brent", "failed")


def test_validate_dataset_rows_rejects_bad_period_and_empty_batch() -> None:
    with pytest.raises(ValueError, match="zero observations"):
        validate_dataset_rows("worldbank_brent", [])

    bad_period = [
        ObservationRow("worldbank_brent", "brent_usd", "2026-13", 95.3, "USD/bbl", "monthly")
    ]
    with pytest.raises(ValueError, match="Invalid period"):
        validate_dataset_rows("worldbank_brent", bad_period)


def test_day_weighted_fuel_teaching_example_leap_february_and_incomplete_month() -> None:
    # C2 teaching example: 30-day April, carried-in RM3.00 for 10 days (Apr 1..10),
    # RM3.30 effective Apr 11 for 20 days (Apr 11..30) -> (10*3.00 + 20*3.30)/30 = RM3.200
    res = _day_weighted_monthly_fuel(
        [
            (date(2026, 3, 25), 3.00),
            (date(2026, 4, 11), 3.30),
        ]
    )
    assert res["2026-04"] == (Decimal("3.200"), 30, True)
    # March started mid-month (Mar 25..31 = 7 days) -> flagged incomplete!
    assert res["2026-03"] == (Decimal("3.000"), 7, False)

    # Leap February 2024 (29 days): 14 days @ RM2.00 + 15 days @ RM2.29
    leap = _day_weighted_monthly_fuel(
        [
            (date(2024, 1, 20), 2.00),
            (date(2024, 2, 15), 2.29),
        ]
    )
    expected_feb = (
        (Decimal("2.00") * 14 + Decimal("2.29") * 15) / Decimal(29)
    ).quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)
    assert leap["2024-02"] == (expected_feb, 29, True)


def test_independent_full_precision_brent_myr_arithmetic() -> None:
    brent_usd = Decimal("95.30")
    myr_per_usd = Decimal("4.0924")
    exact_product = brent_usd * myr_per_usd
    assert exact_product == Decimal("390.005720")
    rounded = exact_product.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    assert rounded == Decimal("390.01")
