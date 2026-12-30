import ExcelJS from 'exceljs';
import { parse } from 'csv-parse/sync';
import {
  FETCH_TIMEOUT_MS,
  FUEL_SERIES_META,
  MARKET_LICENCES,
  MARKET_SOURCES,
  MAX_FETCH_RETRIES,
  VERIFIED_MONTHLY_FX_CURRENCIES,
  getMarketRevalidateSeconds,
  getWorldBankMonthlyXlsxUrl,
} from './config';
import {
  parseNullableNumber,
  parseWorldBankMonthPeriod,
  toYearMonth,
} from './calculations';
import {
  getRequestedMarketReadSource,
  readDatasetFromNeon,
  sanitizeFallbackReason,
} from './neon-reader';
import type { DashboardMarketPayload, DatasetResult, MarketReadSource, Observation } from './types';

const lastKnownGood = new Map<string, DatasetResult>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerVal: string | null): number | null {
  if (!headerVal) return null;
  const seconds = Number(headerVal);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 15000);
  }
  const dateMs = Date.parse(headerVal);
  if (!Number.isNaN(dateMs)) {
    return Math.min(Math.max(dateMs - Date.now(), 500), 15000);
  }
  return null;
}

async function fetchWithPolicy(
  url: string,
  options?: { bypassCache?: boolean }
): Promise<Response> {
  const revalidate = getMarketRevalidateSeconds();
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_FETCH_RETRIES; attempt++) {
    try {
      const fetchInit: RequestInit & { next?: { revalidate: number } } = {
        headers: {
          'User-Agent': 'hannweb-dashboard/1.0',
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      };

      if (options?.bypassCache) {
        fetchInit.cache = 'no-store';
      } else {
        fetchInit.next = { revalidate };
      }

      const res = await fetch(url, fetchInit);

      if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
        if (attempt < MAX_FETCH_RETRIES) {
          const retryMs = parseRetryAfterMs(res.headers.get('retry-after')) ?? 1000 * (attempt + 1);
          await sleep(retryMs);
          continue;
        }
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }

      return res;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_FETCH_RETRIES) {
        await sleep(800 * (attempt + 1));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Failed to fetch ${url}`);
}

function parseCsvRecords(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const rows = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_column_count: true,
  }) as Record<string, string>[];

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

function assertHeaders(datasetName: string, headers: string[], required: string[]): void {
  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    throw new Error(`${datasetName} schema mismatch: missing required column(s): ${missing.join(', ')}`);
  }
}

async function withSnapshotFallback(
  datasetId: string,
  fallbackMeta: Omit<
    DatasetResult,
    | 'observations'
    | 'sourceUpdatedAt'
    | 'retrievedAt'
    | 'lastSuccessfulFetchAt'
    | 'status'
    | 'requestedSource'
    | 'actualSource'
    | 'fallbackReason'
  >,
  directLoader: () => Promise<{ observations: Observation[]; sourceUpdatedAt: string | null }>
): Promise<DatasetResult> {
  const nowIso = new Date().toISOString();
  const requestedSource: MarketReadSource = getRequestedMarketReadSource();
  const cacheKey = `${datasetId}:${requestedSource}`;

  let actualSource: MarketReadSource = 'direct';
  let fallbackReason: string | null = null;

  try {
    let loaded: { observations: Observation[]; sourceUpdatedAt: string | null };

    if (requestedSource === 'neon') {
      try {
        const neonData = await readDatasetFromNeon(datasetId);
        loaded = {
          observations: neonData.observations,
          sourceUpdatedAt: neonData.sourceUpdatedAt,
        };
        actualSource = 'neon';
      } catch (neonErr) {
        fallbackReason = sanitizeFallbackReason(neonErr);
        console.warn(`Neon read for ${datasetId} failed, falling back to direct:`, fallbackReason);
        loaded = await directLoader();
        actualSource = 'direct';
      }
    } else {
      loaded = await directLoader();
      actualSource = 'direct';
    }

    const result: DatasetResult = {
      ...fallbackMeta,
      observations: loaded.observations,
      sourceUpdatedAt: loaded.sourceUpdatedAt,
      retrievedAt: nowIso,
      lastSuccessfulFetchAt: nowIso,
      status: 'ok',
      requestedSource,
      actualSource,
      fallbackReason,
    };
    lastKnownGood.set(cacheKey, result);
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown ingestion error';
    const prior = lastKnownGood.get(cacheKey);
    if (prior) {
      return {
        ...prior,
        retrievedAt: nowIso,
        status: 'stale',
        requestedSource,
        fallbackReason,
        errorMessage: message,
      };
    }
    return {
      ...fallbackMeta,
      observations: [],
      sourceUpdatedAt: null,
      retrievedAt: nowIso,
      lastSuccessfulFetchAt: null,
      status: 'unavailable',
      requestedSource,
      actualSource,
      fallbackReason,
      errorMessage: message,
    };
  }
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object' && 'richText' in val && Array.isArray(val.richText)) {
    return val.richText.map((r) => r.text).join('').trim();
  }
  if (typeof val === 'object' && 'result' in val && val.result !== undefined) {
    return String(val.result).trim();
  }
  return String(val).trim();
}

export async function fetchWorldBankBrent(options?: { bypassCache?: boolean }): Promise<DatasetResult> {
  const xlsxUrl = getWorldBankMonthlyXlsxUrl();

  return withSnapshotFallback(
    'worldbank_brent',
    {
      datasetId: 'worldbank_brent',
      title: 'Brent Crude Oil (Monthly)',
      sourceUrl: MARKET_SOURCES.worldBankLandingUrl,
      sourceLabel: 'World Bank Commodity Markets (Pink Sheet)',
      licence: MARKET_LICENCES.ccBy40.label,
      licenceUrl: MARKET_LICENCES.ccBy40.url,
    },
    async () => {
      const res = await fetchWithPolicy(xlsxUrl, options);
      const arrayBuf = await res.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuf);

      const sheet = workbook.worksheets.find((ws) => /^monthly\s*prices$/i.test(ws.name.trim()));
      if (!sheet) {
        throw new Error(
          `World Bank workbook missing "Monthly Prices" sheet (found: ${workbook.worksheets.map((w) => w.name).join(', ')})`
        );
      }

      let sourceUpdatedAt: string | null = null;
      let headerRowIndex = -1;
      let brentColIndex = -1;

      const maxScanRows = Math.min(sheet.rowCount, 15);
      for (let r = 1; r <= maxScanRows; r++) {
        const row = sheet.getRow(r);
        const firstCell = cellToString(row.getCell(1).value);
        if (!sourceUpdatedAt && /^updated on\s+/i.test(firstCell)) {
          sourceUpdatedAt = firstCell.replace(/^updated on\s+/i, '').trim();
        }
        row.eachCell((cell, colNumber) => {
          const text = cellToString(cell.value);
          if (/^crude oil,\s*brent$/i.test(text)) {
            headerRowIndex = r;
            brentColIndex = colNumber;
          }
        });
        if (headerRowIndex !== -1) break;
      }

      if (headerRowIndex === -1 || brentColIndex === -1) {
        throw new Error('World Bank workbook schema mismatch: could not locate "Crude oil, Brent" column');
      }

      const unitCell = cellToString(sheet.getRow(headerRowIndex + 1).getCell(brentColIndex).value);
      if (!/\$\/bbl/i.test(unitCell)) {
        throw new Error(`World Bank Brent unexpected unit "${unitCell}" (expected $/bbl)`);
      }

      const observations: Observation[] = [];
      for (let r = headerRowIndex + 2; r <= sheet.rowCount; r++) {
        const row = sheet.getRow(r);
        const rawPeriod = cellToString(row.getCell(1).value);
        const period = parseWorldBankMonthPeriod(rawPeriod);
        if (!period) continue;

        const rawVal = row.getCell(brentColIndex).value;
        const numericVal =
          typeof rawVal === 'object' && rawVal !== null && 'result' in rawVal
            ? parseNullableNumber(rawVal.result)
            : parseNullableNumber(rawVal);

        observations.push({
          seriesId: 'brent_usd',
          period,
          value: numericVal,
          unit: 'USD/bbl',
          frequency: 'monthly',
        });
      }

      if (observations.length === 0) {
        throw new Error('World Bank Brent parsed zero valid monthly observations');
      }

      observations.sort((a, b) => a.period.localeCompare(b.period));
      return { observations, sourceUpdatedAt };
    }
  );
}

export async function fetchMalaysianFuelPrices(options?: { bypassCache?: boolean }): Promise<DatasetResult> {
  return withSnapshotFallback(
    'malaysia_fuelprice',
    {
      datasetId: 'malaysia_fuelprice',
      title: 'Malaysian Retail Fuel Prices',
      sourceUrl: 'https://data.gov.my/data-catalogue/fuelprice',
      sourceLabel: 'data.gov.my (Ministry of Finance)',
      licence: MARKET_LICENCES.ccBy40.label,
      licenceUrl: MARKET_LICENCES.ccBy40.url,
    },
    async () => {
      const res = await fetchWithPolicy(MARKET_SOURCES.fuelPriceCsvUrl, options);
      const csvText = await res.text();
      const { headers, rows } = parseCsvRecords(csvText);

      assertHeaders('fuelprice.csv', headers, ['series_type', 'date', 'ron95', 'ron97', 'diesel']);

      const seriesColumns = headers.filter((h) => h !== 'series_type' && h !== 'date');
      const observations: Observation[] = [];

      for (const row of rows) {
        if (row.series_type !== 'level') continue;
        const date = row.date?.trim();
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

        for (const col of seriesColumns) {
          const val = parseNullableNumber(row[col]);
          const meta = FUEL_SERIES_META[col];
          observations.push({
            seriesId: col,
            period: date,
            value: val,
            unit: 'RM/litre',
            frequency: 'weekly',
            region: meta?.region,
            scheme: meta?.scheme,
          });
        }
      }

      observations.sort((a, b) => a.period.localeCompare(b.period) || a.seriesId.localeCompare(b.seriesId));
      const lastModified = res.headers.get('last-modified');
      return { observations, sourceUpdatedAt: lastModified };
    }
  );
}

export async function fetchMonthlyFx(options?: { bypassCache?: boolean }): Promise<DatasetResult> {
  return withSnapshotFallback(
    'malaysia_monthly_fx',
    {
      datasetId: 'malaysia_monthly_fx',
      title: 'Monthly MYR Exchange Rates (Average)',
      sourceUrl: 'https://data.gov.my/data-catalogue/exchangerates',
      sourceLabel: 'data.gov.my (Bank Negara Malaysia)',
      licence: MARKET_LICENCES.ccBy40.label,
      licenceUrl: MARKET_LICENCES.ccBy40.url,
    },
    async () => {
      const res = await fetchWithPolicy(MARKET_SOURCES.monthlyFxCsvUrl, options);
      const csvText = await res.text();
      const { headers, rows } = parseCsvRecords(csvText);

      assertHeaders('exr/monthly.csv', headers, ['date', 'indicator', ...VERIFIED_MONTHLY_FX_CURRENCIES]);

      const currencyColumns = headers.filter((h) => /^[A-Z]{3}$/.test(h));
      const observations: Observation[] = [];
      for (const row of rows) {
        if (row.indicator !== 'avg') continue;
        const ym = toYearMonth(row.date || '');
        if (!ym) continue;

        for (const code of currencyColumns) {
          const val = parseNullableNumber(row[code]);
          observations.push({
            seriesId: code,
            period: ym,
            value: val,
            unit: `MYR per ${code}`,
            frequency: 'monthly',
          });
        }
      }

      observations.sort((a, b) => a.period.localeCompare(b.period) || a.seriesId.localeCompare(b.seriesId));
      const lastModified = res.headers.get('last-modified');
      return { observations, sourceUpdatedAt: lastModified };
    }
  );
}

export async function fetchTransportCpi(options?: { bypassCache?: boolean }): Promise<DatasetResult> {
  return withSnapshotFallback(
    'dosm_cpi_transport',
    {
      datasetId: 'dosm_cpi_transport',
      title: 'Malaysia CPI — Transport Division',
      sourceUrl: 'https://data.gov.my/data-catalogue/cpi_headline',
      sourceLabel: 'OpenDOSM (Department of Statistics Malaysia)',
      licence: MARKET_LICENCES.ccBy40.label,
      licenceUrl: MARKET_LICENCES.ccBy40.url,
    },
    async () => {
      const [mcoicopRes, cpiRes] = await Promise.all([
        fetchWithPolicy(MARKET_SOURCES.mcoicopCsvUrl, options),
        fetchWithPolicy(MARKET_SOURCES.cpi2dCsvUrl, options),
      ]);

      const { headers: mHeaders, rows: mRows } = parseCsvRecords(await mcoicopRes.text());
      assertHeaders('mcoicop.csv', mHeaders, ['digits', 'division', 'desc_en']);

      const transportRow = mRows.find(
        (r) => r.digits === '2' && /^transport$/i.test((r.desc_en || '').trim())
      );
      if (!transportRow || !transportRow.division) {
        throw new Error('Could not resolve Transport 2-digit division code from mcoicop.csv');
      }
      const transportCode = transportRow.division.trim(); // Preserves leading zero e.g. "07"

      const { headers: cHeaders, rows: cRows } = parseCsvRecords(await cpiRes.text());
      assertHeaders('cpi_2d.csv', cHeaders, ['date', 'division', 'index']);

      const observations: Observation[] = [];
      for (const row of cRows) {
        if (row.division !== transportCode) continue;
        const ym = toYearMonth(row.date || '');
        if (!ym) continue;
        observations.push({
          seriesId: `cpi_${transportCode}`,
          period: ym,
          value: parseNullableNumber(row.index),
          unit: 'Index (2010=100)',
          frequency: 'monthly',
        });
      }

      if (observations.length === 0) {
        throw new Error(`No CPI observations found for resolved Transport code "${transportCode}"`);
      }

      observations.sort((a, b) => a.period.localeCompare(b.period));
      return { observations, sourceUpdatedAt: cpiRes.headers.get('last-modified') };
    }
  );
}

export async function fetchCrudeOilIpi(options?: { bypassCache?: boolean }): Promise<DatasetResult> {
  return withSnapshotFallback(
    'dosm_ipi_crude_oil',
    {
      datasetId: 'dosm_ipi_crude_oil',
      title: 'Malaysia IPI — Crude Petroleum Extraction (MSIC 061)',
      sourceUrl: 'https://data.gov.my/data-catalogue/ipi_3d',
      sourceLabel: 'OpenDOSM (Department of Statistics Malaysia)',
      licence: MARKET_LICENCES.ccBy40.label,
      licenceUrl: MARKET_LICENCES.ccBy40.url,
    },
    async () => {
      const res = await fetchWithPolicy(MARKET_SOURCES.ipi3dCsvUrl, options);
      const { headers, rows } = parseCsvRecords(await res.text());
      assertHeaders('ipi_3d.csv', headers, ['series', 'date', 'group', 'index']);

      const observations: Observation[] = [];
      for (const row of rows) {
        if (row.series !== 'abs' || row.group !== '061') continue;
        const ym = toYearMonth(row.date || '');
        if (!ym) continue;
        observations.push({
          seriesId: 'ipi_061_abs',
          period: ym,
          value: parseNullableNumber(row.index),
          unit: 'Output index (not seasonally adjusted)',
          frequency: 'monthly',
        });
      }

      if (observations.length === 0) {
        throw new Error('No IPI observations found for series="abs" and group="061"');
      }

      observations.sort((a, b) => a.period.localeCompare(b.period));
      return { observations, sourceUpdatedAt: res.headers.get('last-modified') };
    }
  );
}

export async function loadDashboardMarketPayload(options?: {
  bypassCache?: boolean;
}): Promise<DashboardMarketPayload> {
  const [brent, fuel, monthlyFx, cpiTransport, ipiCrudeOil] = await Promise.all([
    fetchWorldBankBrent(options),
    fetchMalaysianFuelPrices(options),
    fetchMonthlyFx(options),
    fetchTransportCpi(options),
    fetchCrudeOilIpi(options),
  ]);

  return {
    brent,
    fuel,
    monthlyFx,
    cpiTransport,
    ipiCrudeOil,
    generatedAt: new Date().toISOString(),
  };
}
