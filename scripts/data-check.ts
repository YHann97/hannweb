import { loadDashboardMarketPayload } from '../app/lib/market/fetchers';
import {
  computeApproxMyrBrent,
  computeCpiYoY,
  computeLatestFuelPriceGaps,
  deriveAvailableYears,
} from '../app/lib/market/calculations';
import type { DatasetResult } from '../app/lib/market/types';

function summarize(ds: DatasetResult) {
  const valid = ds.observations.filter((o) => o.value !== null);
  const periods = valid.map((o) => o.period).sort();
  const years = deriveAvailableYears(ds.observations);
  const has2026 = years.includes(2026);
  const units = Array.from(new Set(ds.observations.map((o) => o.unit)));
  const series = Array.from(new Set(ds.observations.map((o) => o.seriesId)));

  return {
    datasetId: ds.datasetId,
    status: ds.status,
    totalRows: ds.observations.length,
    nonNullRows: valid.length,
    seriesCount: series.length,
    seriesSample: series.slice(0, 8),
    units,
    firstPeriod: periods[0] ?? null,
    latestPeriod: periods[periods.length - 1] ?? null,
    has2026,
    sourceUpdatedAt: ds.sourceUpdatedAt,
    error: ds.errorMessage ?? null,
  };
}

async function main() {
  console.log('Running dashboard market data check...\n');
  const payload = await loadDashboardMarketPayload({ bypassCache: true });

  const datasets = [
    payload.brent,
    payload.fuel,
    payload.monthlyFx,
    payload.cpiTransport,
    payload.ipiCrudeOil,
  ];

  let anyFailed = false;
  for (const ds of datasets) {
    const info = summarize(ds);
    console.log(JSON.stringify(info, null, 2));
    if (ds.status !== 'ok' || !info.has2026) {
      anyFailed = true;
    }
  }

  const myrBrent = computeApproxMyrBrent(
    payload.brent.observations,
    payload.monthlyFx.observations.filter((o) => o.seriesId === 'USD')
  );
  const cpiYoY = computeCpiYoY(payload.cpiTransport.observations);
  const gaps = computeLatestFuelPriceGaps(payload.fuel.observations);

  console.log('\nDerived checks:');
  console.log('Approx MYR Brent latest:', myrBrent[myrBrent.length - 1] ?? null);
  console.log('CPI Transport YoY latest:', cpiYoY[cpiYoY.length - 1] ?? null);
  console.log(
    'Latest Fuel Price Gaps:',
    gaps.map((g) => ({ id: g.id, period: g.period, gapPerLitre: g.gapPerLitre, status: g.status }))
  );

  if (anyFailed) {
    console.error('\nData check detected unavailable or missing-2026 dataset(s).');
    process.exit(1);
  }
  console.log('\nAll market datasets passed schema, availability, and 2026 coverage checks.');
}

main().catch((err) => {
  console.error('data:check crashed:', err);
  process.exit(1);
});
