"""Offline unit tests for P1.7 automated data quality checks."""

from datetime import datetime, timezone

from pipeline.quality import (
    EXPECTED_DATASETS,
    QualitySnapshot,
    evaluate_quality_snapshot,
)


def _healthy_snapshot() -> QualitySnapshot:
    now = datetime(2026, 12, 30, 6, 0, tzinfo=timezone.utc)
    return QualitySnapshot(
        obs_counts_by_dataset={ds: 100 for ds in EXPECTED_DATASETS},
        latest_run_status_by_dataset={ds: "ok" for ds in EXPECTED_DATASETS},
        max_period_by_dataset={
            "worldbank_brent": "2026-11",
            "malaysia_monthly_fx": "2026-11",
            "malaysia_fuelprice": "2026-12-24",
            "dosm_cpi_transport": "2026-11",
            "dosm_ipi_crude_oil": "2026-10",
        },
        negative_value_count=0,
        view_row_counts={
            "v_brent_myr_monthly": 359,
            "v_cpi_transport_yoy": 551,
            "v_fuel_monthly_day_weighted": 900,
        },
        brent_view_parity_diff=0.0,
        last_fetch_by_dataset={ds: now for ds in EXPECTED_DATASETS},
    )


def test_healthy_snapshot_passes_all_six_checks() -> None:
    now = datetime(2026, 12, 30, 7, 0, tzinfo=timezone.utc)
    results = evaluate_quality_snapshot(_healthy_snapshot(), now=now)
    assert len(results) == 6
    assert all(r.passed for r in results)


def test_detects_missing_dataset_and_failed_run() -> None:
    snap = _healthy_snapshot()
    counts = dict(snap.obs_counts_by_dataset)
    counts["worldbank_brent"] = 0
    runs = dict(snap.latest_run_status_by_dataset)
    runs["worldbank_brent"] = "failed"
    broken = QualitySnapshot(
        obs_counts_by_dataset=counts,
        latest_run_status_by_dataset=runs,
        max_period_by_dataset=snap.max_period_by_dataset,
        negative_value_count=0,
        view_row_counts=snap.view_row_counts,
        brent_view_parity_diff=0.0,
        last_fetch_by_dataset=snap.last_fetch_by_dataset,
    )
    by_name = {r.name: r for r in evaluate_quality_snapshot(broken)}
    assert not by_name["expected_datasets_present"].passed
    assert "worldbank_brent" in by_name["expected_datasets_present"].detail
    assert not by_name["latest_runs_healthy"].passed
    assert "worldbank_brent=failed" in by_name["latest_runs_healthy"].detail


def test_detects_stale_observation_negative_values_and_view_mismatch() -> None:
    snap = _healthy_snapshot()
    periods = dict(snap.max_period_by_dataset)
    periods["dosm_ipi_crude_oil"] = "2025-12"
    broken = QualitySnapshot(
        obs_counts_by_dataset=snap.obs_counts_by_dataset,
        latest_run_status_by_dataset=snap.latest_run_status_by_dataset,
        max_period_by_dataset=periods,
        negative_value_count=3,
        view_row_counts={
            "v_brent_myr_monthly": 359,
            "v_cpi_transport_yoy": 0,
            "v_fuel_monthly_day_weighted": 900,
        },
        brent_view_parity_diff=0.25,
        last_fetch_by_dataset={ds: None for ds in EXPECTED_DATASETS},
    )
    now = datetime(2026, 12, 30, 7, 0, tzinfo=timezone.utc)
    by_name = {r.name: r for r in evaluate_quality_snapshot(broken, now=now)}
    assert not by_name["observation_recency_within_cadence"].passed
    assert not by_name["positive_domain_values"].passed
    assert not by_name["analytical_views_populated"].passed
    assert not by_name["freshness_metadata_present"].passed
