-- P1.4 · PostgreSQL Schema for hannweb Market Data Pipeline (Neon Free / PostgreSQL 16+)
-- Idempotent DDL: safe to run repeatedly with CREATE TABLE IF NOT EXISTS.

-- 1. Dataset registry: one row per upstream publisher feed
CREATE TABLE IF NOT EXISTS datasets (
    dataset_id              TEXT PRIMARY KEY,
    title                   TEXT NOT NULL,
    source_url              TEXT NOT NULL,
    source_label            TEXT NOT NULL,
    licence                 TEXT NOT NULL DEFAULT 'CC BY 4.0',
    source_updated_at       TEXT NULL,
    last_successful_fetch_at TIMESTAMPTZ NULL,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Append-only audit log of every ingestion attempt (both successes and failures)
CREATE TABLE IF NOT EXISTS ingestion_runs (
    run_id          BIGSERIAL PRIMARY KEY,
    dataset_id      TEXT NOT NULL REFERENCES datasets(dataset_id) ON DELETE RESTRICT,
    started_at      TIMESTAMPTZ NOT NULL,
    finished_at     TIMESTAMPTZ NOT NULL,
    status          TEXT NOT NULL CHECK (status IN ('ok', 'failed')),
    rows_read       INTEGER NOT NULL DEFAULT 0 CHECK (rows_read >= 0),
    rows_upserted   INTEGER NOT NULL DEFAULT 0 CHECK (rows_upserted >= 0),
    error_message   TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_dataset_started
    ON ingestion_runs (dataset_id, started_at DESC);

-- 3. Unified long-format observations across all 5 datasets
--    Composite PK (dataset_id, series_id, period) guarantees zero duplicate keys
--    and powers idempotent INSERT ... ON CONFLICT DO UPDATE upserts.
CREATE TABLE IF NOT EXISTS observations (
    dataset_id      TEXT NOT NULL REFERENCES datasets(dataset_id) ON DELETE RESTRICT,
    series_id       TEXT NOT NULL,  -- e.g. 'brent_usd', 'USD', 'ron95_budi95', 'cpi_07', 'ipi_061_abs'
    period          TEXT NOT NULL,  -- 'YYYY-MM' for monthly; 'YYYY-MM-DD' for effective/weekly dates
    value           DOUBLE PRECISION NULL,  -- NULL = missing/pre-scheme (never 0)
    unit            TEXT NOT NULL,
    frequency       TEXT NOT NULL CHECK (frequency IN ('monthly', 'weekly', 'daily')),
    region          TEXT NULL,
    scheme          TEXT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (dataset_id, series_id, period),
    CHECK (period ~ '^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$')
);

CREATE INDEX IF NOT EXISTS idx_observations_series_period
    ON observations (series_id, period DESC);
