"""Automated post-load data quality checks for the hannweb Neon PostgreSQL database (P1.7)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timezone
import sys

import psycopg

from pipeline.load_pg import get_database_url

EXPECTED_DATASETS = (
    "worldbank_brent",
    "malaysia_monthly_fx",
    "malaysia_fuelprice",
    "dosm_cpi_transport",
    "dosm_ipi_crude_oil",
)


# Maximum allowed lag (in days) between the latest published observation period and today,
# accounting for normal official statistical publication lags (e.g. DOSM IPI ~2 months).
MAX_OBSERVATION_LAG_DAYS: dict[str, int] = {
    "worldbank_brent": 95,
    "malaysia_monthly_fx": 95,
    "malaysia_fuelprice": 21,
    "dosm_cpi_transport": 95,
    "dosm_ipi_crude_oil": 95,
}


def _period_to_date(period: str) -> date | None:
    if len(period) == 7:
        try:
            return date(int(period[0:4]), int(period[5:7]), 1)
        except ValueError:
            return None
    if len(period) == 10:
        try:
            return date(int(period[0:4]), int(period[5:7]), int(period[8:10]))
        except ValueError:
            return None
    return None


@dataclass(frozen=True)
class QualityCheckResult:
    name: str
    passed: bool
    detail: str


@dataclass(frozen=True)
class QualitySnapshot:
    obs_counts_by_dataset: dict[str, int]
    latest_run_status_by_dataset: dict[str, str]
    max_period_by_dataset: dict[str, str]
    negative_value_count: int
    view_row_counts: dict[str, int]
    brent_view_parity_diff: float | None
    last_fetch_by_dataset: dict[str, datetime | None]


def evaluate_quality_snapshot(
    snap: QualitySnapshot,
    now: datetime | None = None,
) -> list[QualityCheckResult]:
    """Evaluate all 6 data quality rules on an extracted database snapshot."""
    ref_now = now or datetime.now(timezone.utc)
    results: list[QualityCheckResult] = []

    # 1. All 5 expected datasets exist and have non-zero observations
    missing_or_empty = [
        ds for ds in EXPECTED_DATASETS if snap.obs_counts_by_dataset.get(ds, 0) <= 0
    ]
    results.append(
        QualityCheckResult(
            name="expected_datasets_present",
            passed=len(missing_or_empty) == 0,
            detail=(
                f"All {len(EXPECTED_DATASETS)} datasets populated"
                if not missing_or_empty
                else f"Missing or empty datasets: {', '.join(missing_or_empty)}"
            ),
        )
    )

    # 2. Latest ingestion run for every expected dataset succeeded
    unhealthy = [
        f"{ds}={snap.latest_run_status_by_dataset.get(ds, 'missing')}"
        for ds in EXPECTED_DATASETS
        if snap.latest_run_status_by_dataset.get(ds) != "ok"
    ]
    results.append(
        QualityCheckResult(
            name="latest_runs_healthy",
            passed=len(unhealthy) == 0,
            detail=(
                "Latest ingestion_runs status='ok' for all 5 datasets"
                if not unhealthy
                else f"Unhealthy latest runs: {', '.join(unhealthy)}"
            ),
        )
    )

    # 3. Cadence-aware observation recency (separates observation date from download timestamp)
    ref_date = ref_now.date()
    stale_series: list[str] = []
    for ds in EXPECTED_DATASETS:
        max_p = snap.max_period_by_dataset.get(ds, "")
        obs_date = _period_to_date(max_p)
        max_lag = MAX_OBSERVATION_LAG_DAYS[ds]
        if obs_date is None or (ref_date - obs_date).days > max_lag:
            stale_series.append(f"{ds}({max_p or 'none'})")
    results.append(
        QualityCheckResult(
            name="observation_recency_within_cadence",
            passed=len(stale_series) == 0,
            detail=(
                "All 5 datasets within expected publication cadence"
                if not stale_series
                else f"Stale observation period(s): {', '.join(stale_series)}"
            ),
        )
    )

    # 4. No negative prices, exchange rates, or indices
    results.append(
        QualityCheckResult(
            name="positive_domain_values",
            passed=snap.negative_value_count == 0,
            detail=(
                "Zero negative values across all observations"
                if snap.negative_value_count == 0
                else f"Found {snap.negative_value_count} negative observation(s)"
            ),
        )
    )

    # 5. Analytical views populated & Brent MYR view matches raw multiplication within 0.01
    required_views = (
        "v_brent_myr_monthly",
        "v_cpi_transport_yoy",
        "v_fuel_monthly_day_weighted",
    )
    empty_views = [v for v in required_views if snap.view_row_counts.get(v, 0) <= 0]
    parity_ok = snap.brent_view_parity_diff is not None and snap.brent_view_parity_diff <= 0.01
    results.append(
        QualityCheckResult(
            name="analytical_views_populated",
            passed=len(empty_views) == 0 and parity_ok,
            detail=(
                f"Views populated ({', '.join(f'{v}={snap.view_row_counts[v]}' for v in required_views)}); "
                f"Brent MYR parity diff={snap.brent_view_parity_diff:.4f}"
                if not empty_views and parity_ok and snap.brent_view_parity_diff is not None
                else f"Empty views={empty_views or 'none'}, parity_diff={snap.brent_view_parity_diff}"
            ),
        )
    )

    # 6. Freshness metadata recorded for every dataset
    missing_ts = [ds for ds in EXPECTED_DATASETS if snap.last_fetch_by_dataset.get(ds) is None]
    if missing_ts:
        freshness_detail = f"Missing last_successful_fetch_at for: {', '.join(missing_ts)}"
    else:
        max_age_h = max(
            (ref_now - ts).total_seconds() / 3600.0
            for ts in snap.last_fetch_by_dataset.values()
            if ts is not None
        )
        freshness_detail = f"All 5 datasets have fetch timestamps (oldest load: {max_age_h:.1f}h ago)"
    results.append(
        QualityCheckResult(
            name="freshness_metadata_present",
            passed=len(missing_ts) == 0,
            detail=freshness_detail,
        )
    )

    return results


def fetch_quality_snapshot(database_url: str | None = None) -> QualitySnapshot:
    """Collect read-only quality metrics from Neon PostgreSQL."""
    dsn = database_url or get_database_url()
    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT dataset_id, COUNT(value), COALESCE(MAX(period), '')
            FROM observations
            WHERE value IS NOT NULL
            GROUP BY dataset_id;
            """
        )
        obs_counts: dict[str, int] = {}
        max_periods: dict[str, str] = {}
        for ds_id, cnt, max_p in cur.fetchall():
            obs_counts[ds_id] = int(cnt)
            max_periods[ds_id] = str(max_p)

        cur.execute(
            """
            SELECT DISTINCT ON (dataset_id) dataset_id, status
            FROM ingestion_runs
            ORDER BY dataset_id, started_at DESC;
            """
        )
        latest_runs = {str(ds_id): str(status) for ds_id, status in cur.fetchall()}

        cur.execute("SELECT COUNT(*) FROM observations WHERE value < 0;")
        neg_count = int(cur.fetchone()[0])

        view_counts: dict[str, int] = {}
        for view_name in (
            "v_brent_myr_monthly",
            "v_cpi_transport_yoy",
            "v_fuel_monthly_day_weighted",
        ):
            cur.execute(f"SELECT COUNT(*) FROM {view_name};")
            view_counts[view_name] = int(cur.fetchone()[0])

        cur.execute(
            """
            SELECT ABS(brent_myr_approx - ROUND((brent_usd * myr_per_usd)::numeric, 2))
            FROM v_brent_myr_monthly
            ORDER BY period DESC
            LIMIT 1;
            """
        )
        parity_row = cur.fetchone()
        parity_diff = float(parity_row[0]) if parity_row and parity_row[0] is not None else None

        cur.execute("SELECT dataset_id, last_successful_fetch_at FROM datasets;")
        last_fetch = {str(ds_id): ts for ds_id, ts in cur.fetchall()}

    return QualitySnapshot(
        obs_counts_by_dataset=obs_counts,
        latest_run_status_by_dataset=latest_runs,
        max_period_by_dataset=max_periods,
        negative_value_count=neg_count,
        view_row_counts=view_counts,
        brent_view_parity_diff=parity_diff,
        last_fetch_by_dataset=last_fetch,
    )


def run_quality_checks(database_url: str | None = None) -> list[QualityCheckResult]:
    snap = fetch_quality_snapshot(database_url=database_url)
    return evaluate_quality_snapshot(snap)


if __name__ == "__main__":
    checks = run_quality_checks()
    all_passed = True
    for check in checks:
        tag = "PASS" if check.passed else "FAIL"
        print(f"[{tag}] {check.name:28s} — {check.detail}")
        if not check.passed:
            all_passed = False
    sys.exit(0 if all_passed else 1)
