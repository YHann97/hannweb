"""Offline unit tests for the PostgreSQL transactional upsert loader (P1.5a)."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pytest

from pipeline.load_pg import (
    DatasetMeta,
    ObservationRow,
    deduplicate_rows,
    get_database_url,
    load_dataset_into_pg,
    record_failed_run,
)


class _FakeCursor:
    def __init__(self, log: list[tuple[str, Any]]) -> None:
        self.log = log

    def __enter__(self) -> _FakeCursor:
        return self

    def __exit__(self, *args: object) -> None:
        return None

    def execute(self, sql: str, params: Any = None) -> None:
        self.log.append(("execute", sql.strip().splitlines()[0], params))

    def executemany(self, sql: str, params_seq: list[Any]) -> None:
        self.log.append(("executemany", sql.strip().splitlines()[0], list(params_seq)))


class _FakeConn:
    def __init__(self) -> None:
        self.log: list[tuple[str, Any]] = []
        self.tx_count = 0

    def cursor(self) -> _FakeCursor:
        return _FakeCursor(self.log)

    @contextmanager
    def transaction(self):
        self.tx_count += 1
        yield


def test_get_database_url_raises_when_missing(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    empty_env = tmp_path / ".env.local"
    empty_env.write_text("DASHBOARD_DATA_MODE=real\n", encoding="utf-8")
    with pytest.raises(RuntimeError, match="DATABASE_URL is not set"):
        get_database_url(env_local_path=empty_env)


def test_get_database_url_reads_from_env_local_and_validates_scheme(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    env_file = tmp_path / ".env.local"
    env_file.write_text('DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"\n', encoding="utf-8")
    assert get_database_url(env_local_path=env_file).startswith("postgresql://")

    bad_file = tmp_path / ".env.bad"
    bad_file.write_text("DATABASE_URL=mysql://user:pass@host/db\n", encoding="utf-8")
    with pytest.raises(ValueError, match="postgresql://"):
        get_database_url(env_local_path=bad_file)


def test_deduplicate_rows_keeps_latest_revision_for_same_key() -> None:
    rows = [
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 94.0, "USD/bbl", "monthly"),
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.3, "USD/bbl", "monthly"),
        ObservationRow("worldbank_brent", "brent_usd", "2026-10", 125.0, "USD/bbl", "monthly"),
    ]
    deduped = deduplicate_rows(rows)
    assert len(deduped) == 2
    assert deduped[0].period == "2026-10"
    assert deduped[1].period == "2026-11"
    assert deduped[1].value == 95.3


def test_load_dataset_into_pg_runs_in_single_transaction_and_logs_ok() -> None:
    conn = _FakeConn()
    meta = DatasetMeta(
        "worldbank_brent",
        "Brent Crude Oil (Monthly)",
        "https://example.test/wb",
        "World Bank",
    )
    rows = [
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.3, "USD/bbl", "monthly"),
        ObservationRow("worldbank_brent", "brent_usd", "2026-11", 95.3, "USD/bbl", "monthly"),
    ]
    count = load_dataset_into_pg(conn, meta, rows, source_updated_at="December 02, 2026")
    assert count == 1
    assert conn.tx_count == 1
    # 1: upsert dataset, 2: executemany observations (deduped to 1), 3: insert ingestion_runs ('ok')
    assert len(conn.log) == 3
    assert conn.log[0][0] == "execute" and "INSERT INTO datasets" in conn.log[0][1]
    assert conn.log[1][0] == "executemany" and len(conn.log[1][2]) == 1
    assert conn.log[2][0] == "execute" and conn.log[2][2][3] == "ok"


def test_record_failed_run_logs_failure_without_touching_observations() -> None:
    conn = _FakeConn()
    meta = DatasetMeta("worldbank_brent", "Brent", "https://example.test", "World Bank")
    record_failed_run(conn, meta, datetime.now(timezone.utc), "HTTP 503")
    assert conn.tx_count == 1
    assert len(conn.log) == 2
    assert "INSERT INTO ingestion_runs" in conn.log[1][1]
    assert conn.log[1][2][3] == "failed"
    assert conn.log[1][2][6] == "HTTP 503"
