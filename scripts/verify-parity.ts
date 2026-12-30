import { loadDashboardMarketPayload } from '../app/lib/market/fetchers';
import type { DashboardMarketPayload, DatasetResult } from '../app/lib/market/types';

const TOLERANCE = 1e-4;

function toList(p: DashboardMarketPayload): DatasetResult[] {
  return [p.brent, p.fuel, p.monthlyFx, p.cpiTransport, p.ipiCrudeOil];
}

function compareDatasets(directDs: DatasetResult, neonDs: DatasetResult) {
  const directMap = new Map<string, number | null>();
  for (const o of directDs.observations) {
    directMap.set(`${o.seriesId}|${o.period}`, o.value);
  }
  const neonMap = new Map<string, number | null>();
  for (const o of neonDs.observations) {
    neonMap.set(`${o.seriesId}|${o.period}`, o.value);
  }

  let shared = 0;
  let mismatches = 0;
  let maxDiff = 0;
  const onlyInDirect: string[] = [];
  const onlyInNeon: string[] = [];

  for (const [k, dVal] of directMap.entries()) {
    if (!neonMap.has(k)) {
      onlyInDirect.push(k);
      continue;
    }
    shared += 1;
    const nVal = neonMap.get(k) ?? null;
    if (dVal === null && nVal === null) continue;
    if (dVal === null || nVal === null) {
      mismatches += 1;
      continue;
    }
    const diff = Math.abs(dVal - nVal);
    if (diff > maxDiff) maxDiff = diff;
    if (diff > TOLERANCE) mismatches += 1;
  }

  for (const k of neonMap.keys()) {
    if (!directMap.has(k)) onlyInNeon.push(k);
  }

  return {
    datasetId: directDs.datasetId,
    directCount: directDs.observations.length,
    neonCount: neonDs.observations.length,
    shared,
    mismatches,
    maxDiff: Number(maxDiff.toFixed(6)),
    onlyInDirectCount: onlyInDirect.length,
    onlyInNeonCount: onlyInNeon.length,
  };
}

async function main() {
  let failed = false;

  // Mode 1: Direct mode
  process.env.MARKET_READ_SOURCE = 'direct';
  console.log('=== Mode 1: Direct Provider Read ===');
  const directPayload = await loadDashboardMarketPayload({ bypassCache: true });
  for (const ds of toList(directPayload)) {
    const ok = ds.status === 'ok' && ds.requestedSource === 'direct' && ds.actualSource === 'direct';
    console.log(
      `  [${ok ? 'PASS' : 'FAIL'}] ${ds.datasetId.padEnd(20)} requested=${ds.requestedSource} actual=${ds.actualSource} rows=${ds.observations.length}`
    );
    if (!ok) failed = true;
  }

  // Mode 2: Strict Neon mode (FAIL if any silent fallback occurs)
  process.env.MARKET_READ_SOURCE = 'neon';
  console.log('\n=== Mode 2: Strict Neon Read + Shared-History Parity ===');
  const neonPayload = await loadDashboardMarketPayload({ bypassCache: true });
  const directList = toList(directPayload);
  const neonList = toList(neonPayload);
  for (let i = 0; i < directList.length; i++) {
    const d = directList[i];
    const n = neonList[i];
    const cmp = compareDatasets(d, n);
    const ok =
      n.status === 'ok' &&
      n.requestedSource === 'neon' &&
      n.actualSource === 'neon' &&
      cmp.mismatches === 0 &&
      cmp.shared > 0;
    console.log(
      `  [${ok ? 'PASS' : 'FAIL'}] ${n.datasetId.padEnd(20)} actual=${n.actualSource} shared=${cmp.shared} mismatches=${cmp.mismatches} maxDiff=${cmp.maxDiff} unmatched(D:${cmp.onlyInDirectCount}/N:${cmp.onlyInNeonCount})`
    );
    if (!ok) failed = true;
  }

  // Mode 3: Simulated Neon failure -> must fall back cleanly to direct with sanitised reason
  const origDbUrl = process.env.DATABASE_URL;
  const origReadUrl = process.env.DATABASE_READ_URL;
  process.env.MARKET_READ_SOURCE = 'neon';
  process.env.DATABASE_URL = 'postgresql://fakeuser:fakesecret@127.0.0.1:1/nonexistent';
  delete process.env.DATABASE_READ_URL;

  console.log('\n=== Mode 3: Simulated Neon Failure -> Direct Fallback ===');
  try {
    const fallbackPayload = await loadDashboardMarketPayload({ bypassCache: true });
    for (const ds of toList(fallbackPayload)) {
      const noLeak = !(ds.fallbackReason || '').includes('fakesecret');
      const ok =
        ds.status === 'ok' &&
        ds.requestedSource === 'neon' &&
        ds.actualSource === 'direct' &&
        Boolean(ds.fallbackReason) &&
        noLeak;
      console.log(
        `  [${ok ? 'PASS' : 'FAIL'}] ${ds.datasetId.padEnd(20)} requested=${ds.requestedSource} actual=${ds.actualSource} reason="${ds.fallbackReason}"`
      );
      if (!ok) failed = true;
    }
  } finally {
    if (origDbUrl !== undefined) process.env.DATABASE_URL = origDbUrl;
    else delete process.env.DATABASE_URL;
    if (origReadUrl !== undefined) process.env.DATABASE_READ_URL = origReadUrl;
  }

  if (failed) {
    console.error('\n3-Mode parity verification FAILED.');
    process.exit(1);
  }
  console.log('\nAll 3 modes (Direct, Strict Neon Parity, Simulated Neon Failure Fallback) PASSED.');
}

main().catch((err) => {
  console.error('verify-parity crashed:', err);
  process.exit(1);
});
