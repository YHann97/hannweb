# Dashboard Data & Environment Setup

Prepared: 16 December 2026  
Stack: Next.js `16.2.6` (App Router), React `19.0.0`, TypeScript `5`, Node `v20.18.0`, `npm` (`package-lock.json`).

## Local Setup

1. Ensure Node `v20` (`v20.18.0` tested) and `npm` are active.
2. Install dependencies from the existing lockfile:
   ```bash
   npm ci
   ```
3. Copy `.env.example` to `.env.local` (git-ignored) if you want explicit local overrides. No API keys or secrets are required for any market or transport feed.

### Optional Server-Side Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DASHBOARD_DATA_MODE` | `real` | Selects live publisher ingestion. |
| `MARKET_REVALIDATE_SECONDS` | `86400` | Daily server-side cache TTL (seconds) for Next.js `fetch` revalidation. |
| `WORLD_BANK_MONTHLY_XLSX_URL` | Resolved official Pink Sheet URL in `app/lib/market/config.ts` | Override if World Bank moves `CMO-Historical-Data-Monthly.xlsx` to a new document directory. |

Do not prefix any server-side configuration with `NEXT_PUBLIC_`.

## Commands

- **Validate live sources, schemas, units, and 2026 coverage:**
  ```bash
  npm run data:check
  ```
- **Run domain calculation unit tests:**
  ```bash
  npm run test:market
  ```
- **Typecheck & production build:**
  ```bash
  npx tsc --noEmit
  npm run build
  ```
- **Local development server:**
  ```bash
  npm run dev
  ```
  Open `http://localhost:3000/dashboard`, `/dashboard?section=oil`, and `/dashboard?section=fx`.

## Data Sources, Freshness & Licensing

| Dataset | Source | Cadence & Freshness Policy | Licence |
| --- | --- | --- | --- |
| Singapore bus stops & arrivals | `data.busrouter.sg` / `arrivelah2.busrouter.sg` | Client-side `cache: "no-store"`, 60s `setInterval` while Transport tab is active. | Existing provider terms |
| Daily 11:30 MYR exchange rates | `api.data.gov.my` (`exchangerates_daily_1130`) | Client-side daily BNM 11:30 mid-rate (average of `buying` & `selling`, MYR per 1 unit). | CC BY 4.0 |
| Brent crude oil (monthly) | World Bank Commodity Markets (`CMO-Historical-Data-Monthly.xlsx`, `Monthly Prices` sheet, `Crude oil, Brent`, `$/bbl`) | Server-side `fetch` with daily revalidation (`86400s`) + in-memory last-known-good stale fallback. | CC BY 4.0 |
| Malaysian retail fuel prices | `https://storage.data.gov.my/commodities/fuelprice.csv` (`series_type = level`) | Server-side daily revalidation (`86400s`); preserves schemes/regions separately. | CC BY 4.0 |
| Monthly MYR FX history | `https://storage.data.gov.my/finsector/exr/monthly.csv` (`indicator = avg`, all 27 published currencies) | Server-side daily revalidation (`86400s`); kept distinct from Daily Mid-Rate. | CC BY 4.0 |
| Malaysia Transport CPI | `https://storage.dosm.gov.my/cpi/cpi_2d.csv` + `mcoicop.csv` (dynamically resolves division `"07"`) | Server-side daily revalidation (`86400s`); YoY joined strictly by `YYYY-MM` year-earlier month. | CC BY 4.0 |
| Malaysia Crude Oil IPI | `https://storage.dosm.gov.my/ipi/ipi_3d.csv` (`series = "abs"`, `group = "061"`) | Server-side daily revalidation (`86400s`); output index (not seasonally adjusted). | CC BY 4.0 |

## Caching & Vercel Deployment Notes

- `app/dashboard/page.tsx` exports `revalidate = 86400` and loads all five analytical datasets server-side via `loadDashboardMarketPayload()`.
- `app/api/dashboard/market/route.ts` (`runtime = 'nodejs'`) supports on-demand client retries (`?refresh=1`) without exposing arbitrary URL fetching.
- Each dataset is isolated: if one upstream feed fails, the others still render, and an in-memory last-known-good snapshot is served as `stale` (or `unavailable` with a Retry button if none exists in the current serverless instance).
- **Durability note:** In-memory snapshots do not survive cold starts or fresh Vercel redeploys; Next.js Data Cache (`revalidate: 86400`) handles daily shared caching across requests.
