# P1 · Data Engineering Pipeline Runbook

Updated: 30 December 2026  
Branch: `feat/dashboard-sections`  
Database: Neon Free PostgreSQL (configured via server-side environment variables)

## 1. Architecture Overview

The P1 pipeline runs independently of the Next.js app in `pipeline/` (Python `3.14.7`, isolated `pipeline/.venv`) and stores normalised historical observations in Neon PostgreSQL:

1. **Extract & Validate (Python):**
   - `pipeline/brent.py` — World Bank Commodity Markets Pink Sheet (`.xlsx`, `"Monthly Prices"`, `"Crude oil, Brent"`, `$/bbl`).
   - `pipeline/monthly_fx.py` — `storage.data.gov.my/finsector/exr/monthly.csv` (`indicator == "avg"`, all 27 currencies, unpivoted to long format).
   - `pipeline/fuel.py` — `storage.data.gov.my/commodities/fuelprice.csv` (`series_type == "level"`, 8 fuel/scheme/region series, pre-scheme cells kept `NULL`).
   - `pipeline/dosm.py` — OpenDOSM `mcoicop.csv` + `cpi_2d.csv` (dynamically resolves `"07"` Transport) and `ipi_3d.csv` (`series == "abs"`, `group == "061"` Crude Oil).
2. **Pre-Commit Safety & Transactional Load:**
   - `pipeline/sql/001_schema.sql` — 3 tables: `datasets`, `ingestion_runs`, and `observations` with `PRIMARY KEY (dataset_id, series_id, period)` and date-format `CHECK` constraint.
   - `pipeline/load_pg.py` — validates every dataset via `validate_dataset_rows()` *before* opening a DB transaction (rejecting empty batches, invalid periods, or negative values), then runs per-dataset `with conn.transaction():` upserts (`ON CONFLICT DO UPDATE`) with isolated failure logging into `ingestion_runs`.
3. **Transform (SQL Views):**
   - `pipeline/sql/002_analytics_views.sql` — non-destructive views over raw `observations`:
     - `v_brent_myr_monthly` (calendar-month inner join: `brent_usd × USD`).
     - `v_cpi_transport_yoy` (strict year-earlier calendar join).
     - `v_fuel_monthly_day_weighted` (`LEAD()` + `generate_series` day-weighted monthly averages across month boundaries and leap years).
4. **Quality Gate & Manual Orchestration:**
   - `pipeline/quality.py` — 6 automated read-only checks (expected datasets present, latest `ingestion_runs` `'ok'`, cadence-aware observation recency, zero negative values, analytical view counts + Brent MYR parity `<= 0.01`, freshness timestamps).
   - `pipeline/run_all.py` — single fail-fast command chaining `Load -> Views -> Quality Gate`.
   - `.github/workflows/market-pipeline.yml` — manual-only (`workflow_dispatch`, concurrency-locked, `contents: read`, no cron schedule enabled).
5. **Reversible Dashboard Integration (All 5 Historical Datasets):**
   - `app/lib/market/neon-reader.ts` + `app/lib/market/fetchers.ts` — all 5 historical datasets (`worldbank_brent`, `malaysia_fuelprice`, `malaysia_monthly_fx`, `dosm_cpi_transport`, `dosm_ipi_crude_oil`) support `MARKET_READ_SOURCE=neon` with source-scoped caching (`${datasetId}:${requestedSource}`), explicit provenance (`requestedSource`, `actualSource`, sanitised `fallbackReason`), and automatic fallback to direct publisher fetches.
   - Default in code remains `MARKET_READ_SOURCE=direct`.
   - Live Transport (`busrouter.sg`) and Daily Mid-Rate (`/api/dashboard/fx-daily`) remain 100% independent.

## 2. End-to-End Trace of One Observation (`2026-11` Brent)

1. **Publisher:** World Bank Pink Sheet row `["2026M11", 90.8, 95.3, ...]` (`$/bbl`, updated `December 02, 2026`).
2. **Python parser (`pipeline/brent.py`):** `parse_worldbank_period("2026M11") -> "2026-11"`, `parse_nullable_float(95.3) -> 95.3`, emitted as `BrentObservation(series_id="brent_usd", period="2026-11", value=95.3, unit="USD/bbl")`.
3. **PostgreSQL storage (`pipeline/load_pg.py` → `observations`):** Validated pre-commit, then upserted under composite PK `('worldbank_brent', 'brent_usd', '2026-11')`.
4. **SQL view (`v_brent_myr_monthly`):** Joined on `period = '2026-11'` with `('malaysia_monthly_fx', 'USD', '2026-11') = 4.0924` → `ROUND((95.3 * 4.0924)::numeric, 2) = 390.01 MYR/bbl (approx.)`.
5. **Dashboard (`MARKET_READ_SOURCE=neon`):** `app/lib/market/neon-reader.ts` queries `observations` + `datasets` → `fetchers.ts` attaches `actualSource: 'neon'` → `OilFuelSection.tsx` joins with `USD` (`computeApproxMyrBrent`) → `DashboardChart.tsx`.

## 3. Exact Local Commands

```bash
# 1. Create / refresh isolated Python venv (one-time)
python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt

# 2. Run all offline Python unit tests (60 tests)
pipeline/.venv/bin/python -m pytest -v pipeline/tests/

# 3. Run full end-to-end Neon ingestion + views + quality gate (writes to Neon)
pipeline/.venv/bin/python -m pipeline.run_all

# 4. Run read-only Neon quality gate
pipeline/.venv/bin/python -m pipeline.quality

# 5. Run Next.js checks (TypeScript, unit tests, 3-mode parity, ESLint, production build)
npx tsc --noEmit
npm run test:market
npm run data:parity
npm run lint
npm run build
```

## 4. Environment Variables (Names Only — Never Commit Secrets)

- `DATABASE_URL` — Neon PostgreSQL writer connection string (stored locally in git-ignored `.env.local`; must be configured in GitHub Actions Secrets before dispatching `.github/workflows/market-pipeline.yml`).
- `DATABASE_READ_URL` — Optional least-privilege read-only Neon PostgreSQL connection string preferred by `app/lib/market/neon-reader.ts` when set (falls back to `DATABASE_URL`).
- `MARKET_READ_SOURCE` — `direct` (default) or `neon` (enables Neon read path across all 5 historical datasets).
- `MARKET_REVALIDATE_SECONDS` — Next.js Data Cache TTL (default `86400`).
- `WORLD_BANK_MONTHLY_XLSX_URL` — Optional override if World Bank updates the Pink Sheet directory URL.

## 5. Rollback & Recovery Procedure

- **Switch dashboard back to direct publisher reads:** Set `MARKET_READ_SOURCE=direct` (or unset it) in the target environment and trigger a new deployment (Vercel env changes apply on redeploy).
- **Failed ingestion run:** Each dataset commits inside its own transaction only after pre-commit validation passes; a failed source logs `status = 'failed'` in `ingestion_runs` while prior valid rows in `observations` remain intact. Re-run `python -m pipeline.run_all` once the upstream source recovers.
- **Database rollback:** Re-apply `001_schema.sql` / `002_analytics_views.sql` or restore from a Neon point-in-time branch.

## 6. Known Limitations & Pending Release Steps

- **Pre-existing ESLint warnings/errors in legacy files:** `npm run lint` passes with 0 issues across all P0/P1 dashboard, market, API, script, and test files; 11 errors and 4 warnings remain in untouched legacy files (`BusTime.tsx`, `BusSchedule.tsx`, `NGBusSchedule.tsx`, `BlogCarousel.tsx`, `Accessible.tsx`, `SGDoubleDecker.tsx`).
- **Remote GitHub configuration pending:** Configuring the `DATABASE_URL` GitHub Actions Secret, opening the PR, running the first manual remote workflow dispatch, and optionally enabling a daily `schedule:` cron or production `MARKET_READ_SOURCE=neon` require separate approvals (C5–C7).
