"""Transactional PostgreSQL loader for hannweb P1 market datasets (Neon Free / PostgreSQL 16+)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import math
import os
from pathlib import Path
import re
from typing import Any, Callable, Iterable, Protocol

import psycopg

from pipeline.brent import fetch_brent_observations
from pipeline.dosm import fetch_crude_oil_ipi, fetch_transport_cpi
from pipeline.fuel import fetch_fuel_prices
from pipeline.monthly_fx import fetch_monthly_fx

SCHEMA_SQL_PATH = Path(__file__).resolve().parent / "sql" / "001_schema.sql"
DEFAULT_ENV_LOCAL_PATH = Path(__file__).resolve().parent.parent / ".env.local"


@dataclass(frozen=True)
class DatasetMeta:
    dataset_id: str
    title: str
    source_url: str
    source_label: str
    licence: str = "CC BY 4.0"


@dataclass(frozen=True)
class ObservationRow:
    dataset_id: str
    series_id: str
    period: str
    value: float | None
    unit: str
    frequency: str
    region: str | None = None
    scheme: str | None = None


class _SupportsCursor(Protocol):
    def cursor(self) -> Any: ...
    def transaction(self) -> Any: ...


UPSERT_DATASET_SQL = """
INSERT INTO datasets (
    dataset_id, title, source_url, source_label, licence,
    source_updated_at, last_successful_fetch_at, updated_at
)
VALUES (%s, %s, %s, %s, %s, %s, %s, NOW())
ON CONFLICT (dataset_id) DO UPDATE SET
    title = EXCLUDED.title,
    source_url = EXCLUDED.source_url,
    source_label = EXCLUDED.source_label,
    licence = EXCLUDED.licence,
    source_updated_at = COALESCE(EXCLUDED.source_updated_at, datasets.source_updated_at),
    last_successful_fetch_at = COALESCE(EXCLUDED.last_successful_fetch_at, datasets.last_successful_fetch_at),
    updated_at = NOW();
"""

UPSERT_OBSERVATION_SQL = """
INSERT INTO observations (
    dataset_id, series_id, period, value, unit, frequency, region, scheme, updated_at
)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW())
ON CONFLICT (dataset_id, series_id, period) DO UPDATE SET
    value = EXCLUDED.value,
    unit = EXCLUDED.unit,
    frequency = EXCLUDED.frequency,
    region = EXCLUDED.region,
    scheme = EXCLUDED.scheme,
    updated_at = NOW();
"""

INSERT_RUN_SQL = """
INSERT INTO ingestion_runs (
    dataset_id, started_at, finished_at, status, rows_read, rows_upserted, error_message
)
VALUES (%s, %s, %s, %s, %s, %s, %s);
"""


def _read_env_var_from_file(env_path: Path, key: str) -> str | None:
    if not env_path.is_file():
        return None
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == key:
            cleaned = v.strip().strip('"').strip("'")
            return cleaned or None
    return None


def get_database_url(env_local_path: Path = DEFAULT_ENV_LOCAL_PATH) -> str:
    """Resolve DATABASE_URL from process environment or .env.local without logging its value."""
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        url = _read_env_var_from_file(env_local_path, "DATABASE_URL") or ""
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not set. Add your Neon PostgreSQL connection string to .env.local "
            "(never commit secrets to Git)."
        )
    if not (url.startswith("postgres://") or url.startswith("postgresql://")):
        raise ValueError("DATABASE_URL must start with 'postgresql://' or 'postgres://'")
    return url


_PERIOD_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$")
_VALID_FREQUENCIES = {"monthly", "weekly", "daily"}


def validate_dataset_rows(dataset_id: str, rows: list[ObservationRow]) -> None:
    """Pre-commit publication safety gate: reject invalid rows before opening a DB transaction."""
    if not rows:
        raise ValueError(f"Dataset '{dataset_id}' produced zero observations")

    non_null_count = 0
    for r in rows:
        if r.dataset_id != dataset_id:
            raise ValueError(
                f"Dataset mismatch: expected '{dataset_id}', found '{r.dataset_id}'"
            )
        if not _PERIOD_RE.match(r.period):
            raise ValueError(f"Invalid period '{r.period}' in dataset '{dataset_id}'")
        if r.frequency not in _VALID_FREQUENCIES:
            raise ValueError(f"Invalid frequency '{r.frequency}' in dataset '{dataset_id}'")
        if r.value is not None:
            if not math.isfinite(r.value):
                raise ValueError(f"Non-finite value for {r.series_id}@{r.period}")
            if r.value < 0:
                raise ValueError(
                    f"Negative value {r.value} rejected for {dataset_id}/{r.series_id}@{r.period}"
                )
            non_null_count += 1

    if non_null_count == 0:
        raise ValueError(f"Dataset '{dataset_id}' has zero non-null observations")


def deduplicate_rows(rows: Iterable[ObservationRow]) -> list[ObservationRow]:
    """Deduplicate observations by composite PK (dataset_id, series_id, period), keeping latest."""
    by_key: dict[tuple[str, str, str], ObservationRow] = {}
    for row in rows:
        by_key[(row.dataset_id, row.series_id, row.period)] = row
    return sorted(by_key.values(), key=lambda r: (r.dataset_id, r.period, r.series_id))


def apply_schema(conn: _SupportsCursor, schema_path: Path = SCHEMA_SQL_PATH) -> None:
    """Execute the idempotent DDL migration inside a transaction."""
    sql_text = schema_path.read_text(encoding="utf-8")
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(sql_text)


def load_dataset_into_pg(
    conn: _SupportsCursor,
    meta: DatasetMeta,
    rows: list[ObservationRow],
    source_updated_at: str | None,
    started_at: datetime | None = None,
) -> int:
    """Atomically upsert one dataset's metadata, observations, and 'ok' run log.

    Validates all rows BEFORE opening a DB transaction so invalid data never commits.
    """
    validate_dataset_rows(meta.dataset_id, rows)
    start_ts = started_at or datetime.now(timezone.utc)
    unique_rows = deduplicate_rows(rows)
    finished_at = datetime.now(timezone.utc)

    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(
                UPSERT_DATASET_SQL,
                (
                    meta.dataset_id,
                    meta.title,
                    meta.source_url,
                    meta.source_label,
                    meta.licence,
                    source_updated_at,
                    finished_at,
                ),
            )
            cur.executemany(
                UPSERT_OBSERVATION_SQL,
                [
                    (
                        r.dataset_id,
                        r.series_id,
                        r.period,
                        r.value,
                        r.unit,
                        r.frequency,
                        r.region,
                        r.scheme,
                    )
                    for r in unique_rows
                ],
            )
            cur.execute(
                INSERT_RUN_SQL,
                (
                    meta.dataset_id,
                    start_ts,
                    finished_at,
                    "ok",
                    len(rows),
                    len(unique_rows),
                    None,
                ),
            )
    return len(unique_rows)


def record_failed_run(
    conn: _SupportsCursor,
    meta: DatasetMeta,
    started_at: datetime,
    error_message: str,
) -> None:
    """Record a failed ingestion attempt in its own transaction without altering valid observations."""
    finished_at = datetime.now(timezone.utc)
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(
                UPSERT_DATASET_SQL,
                (
                    meta.dataset_id,
                    meta.title,
                    meta.source_url,
                    meta.source_label,
                    meta.licence,
                    None,
                    None,
                ),
            )
            cur.execute(
                INSERT_RUN_SQL,
                (
                    meta.dataset_id,
                    started_at,
                    finished_at,
                    "failed",
                    0,
                    0,
                    error_message[:1000],
                ),
            )


def _build_sources() -> list[tuple[DatasetMeta, Callable[[], tuple[list[ObservationRow], str | None]]]]:
    def load_brent() -> tuple[list[ObservationRow], str | None]:
        ds = fetch_brent_observations()
        rows = [
            ObservationRow("worldbank_brent", o.series_id, o.period, o.value, o.unit, o.frequency)
            for o in ds.observations
        ]
        return rows, ds.source_updated_at

    def load_monthly_fx() -> tuple[list[ObservationRow], str | None]:
        ds = fetch_monthly_fx()
        rows = [
            ObservationRow("malaysia_monthly_fx", o.series_id, o.period, o.value, o.unit, o.frequency)
            for o in ds.observations
        ]
        return rows, ds.source_updated_at

    def load_fuel() -> tuple[list[ObservationRow], str | None]:
        ds = fetch_fuel_prices()
        rows = [
            ObservationRow(
                "malaysia_fuelprice",
                o.series_id,
                o.period,
                o.value,
                o.unit,
                o.frequency,
                o.region,
                o.scheme,
            )
            for o in ds.observations
        ]
        return rows, ds.source_updated_at

    def load_cpi() -> tuple[list[ObservationRow], str | None]:
        ds = fetch_transport_cpi()
        rows = [
            ObservationRow("dosm_cpi_transport", o.series_id, o.period, o.value, o.unit, o.frequency)
            for o in ds.observations
        ]
        return rows, ds.source_updated_at

    def load_ipi() -> tuple[list[ObservationRow], str | None]:
        ds = fetch_crude_oil_ipi()
        rows = [
            ObservationRow("dosm_ipi_crude_oil", o.series_id, o.period, o.value, o.unit, o.frequency)
            for o in ds.observations
        ]
        return rows, ds.source_updated_at

    return [
        (
            DatasetMeta(
                "worldbank_brent",
                "Brent Crude Oil (Monthly)",
                "https://www.worldbank.org/en/research/commodity-markets",
                "World Bank Commodity Markets (Pink Sheet)",
            ),
            load_brent,
        ),
        (
            DatasetMeta(
                "malaysia_monthly_fx",
                "Monthly MYR Exchange Rates (Average)",
                "https://data.gov.my/data-catalogue/exchangerates",
                "data.gov.my (Bank Negara Malaysia)",
            ),
            load_monthly_fx,
        ),
        (
            DatasetMeta(
                "malaysia_fuelprice",
                "Malaysian Retail Fuel Prices",
                "https://data.gov.my/data-catalogue/fuelprice",
                "data.gov.my (Ministry of Finance)",
            ),
            load_fuel,
        ),
        (
            DatasetMeta(
                "dosm_cpi_transport",
                "Malaysia CPI — Transport Division",
                "https://data.gov.my/data-catalogue/cpi_headline",
                "OpenDOSM (Department of Statistics Malaysia)",
            ),
            load_cpi,
        ),
        (
            DatasetMeta(
                "dosm_ipi_crude_oil",
                "Malaysia IPI — Crude Petroleum Extraction (MSIC 061)",
                "https://data.gov.my/data-catalogue/ipi_3d",
                "OpenDOSM (Department of Statistics Malaysia)",
            ),
            load_ipi,
        ),
    ]


def run_full_ingestion(database_url: str | None = None) -> dict[str, dict[str, Any]]:
    """Apply schema and load all 5 datasets independently into PostgreSQL."""
    dsn = database_url or get_database_url()
    summary: dict[str, dict[str, Any]] = {}

    with psycopg.connect(dsn) as conn:
        apply_schema(conn)
        for meta, fetcher in _build_sources():
            started_at = datetime.now(timezone.utc)
            try:
                rows, source_updated_at = fetcher()
                upserted = load_dataset_into_pg(conn, meta, rows, source_updated_at, started_at)
                summary[meta.dataset_id] = {"status": "ok", "rows_upserted": upserted}
            except Exception as exc:  # noqa: BLE001
                record_failed_run(conn, meta, started_at, str(exc))
                summary[meta.dataset_id] = {"status": "failed", "error": str(exc)}

    return summary


if __name__ == "__main__":
    results = run_full_ingestion()
    for dataset_id, info in results.items():
        print(f"{dataset_id:22s} -> {info}")
