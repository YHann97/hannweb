"""Unified end-to-end runner: schema -> ingestion -> analytical views -> quality gate (P1.8)."""

from __future__ import annotations

from pathlib import Path
import sys

import psycopg

from pipeline.load_pg import get_database_url, run_full_ingestion
from pipeline.quality import run_quality_checks

VIEWS_SQL_PATH = Path(__file__).resolve().parent / "sql" / "002_analytics_views.sql"


def apply_analytical_views(database_url: str) -> None:
    sql_text = VIEWS_SQL_PATH.read_text(encoding="utf-8")
    with psycopg.connect(database_url) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                cur.execute(sql_text)


def main() -> int:
    dsn = get_database_url()

    print("=== 1/3 · Running full dataset ingestion ===")
    ingestion_results = run_full_ingestion(database_url=dsn)
    any_load_failed = False
    for ds_id, info in ingestion_results.items():
        print(f"  {ds_id:22s} -> {info}")
        if info.get("status") != "ok":
            any_load_failed = True

    print("\n=== 2/3 · Refreshing SQL analytical views ===")
    apply_analytical_views(dsn)
    print("  Applied pipeline/sql/002_analytics_views.sql")

    print("\n=== 3/3 · Running data quality gate ===")
    checks = run_quality_checks(database_url=dsn)
    any_check_failed = False
    for check in checks:
        tag = "PASS" if check.passed else "FAIL"
        print(f"  [{tag}] {check.name:28s} — {check.detail}")
        if not check.passed:
            any_check_failed = True

    if any_load_failed or any_check_failed:
        print("\nPipeline finished WITH FAILURES.")
        return 1

    print("\nPipeline finished cleanly (all 5 datasets loaded, all 6 quality checks passed).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
