import type { FuelPriceGapRow, Observation } from './types';

/**
 * Parse World Bank monthly period codes such as "2026M11" -> "2026-11".
 */
export function parseWorldBankMonthPeriod(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})M(0[1-9]|1[0-2])$/.exec(trimmed);
  if (!match) return null;
  return `${match[1]}-${match[2]}`;
}

/**
 * Parse ISO date strings such as "2026-11-01" -> "2026-11" without timezone shifts.
 */
export function toYearMonth(isoDate: string): string | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/.exec(isoDate.trim());
  if (!match) return null;
  return `${match[1]}-${match[2]}`;
}

/**
 * Parse numeric cell values while treating missing markers ("…", "...", "", "NA", null) as null.
 */
export function parseNullableNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '…' || trimmed === '...' || /^n\/?a$/i.test(trimmed) || trimmed === '-') {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Derive sorted unique years present in non-null observations.
 */
export function deriveAvailableYears(observations: Observation[]): number[] {
  const years = new Set<number>();
  for (const obs of observations) {
    if (obs.value === null) continue;
    const match = /^(\d{4})-/.exec(obs.period);
    if (match) {
      years.add(Number.parseInt(match[1], 10));
    }
  }
  return Array.from(years).sort((a, b) => a - b);
}

/**
 * Approximate monthly MYR Brent benchmark:
 * monthly USD/barrel * monthly average MYR/USD for the exact same YYYY-MM period.
 */
export function computeApproxMyrBrent(
  brentUsd: Observation[],
  myrPerUsdMonthly: Observation[]
): Observation[] {
  const fxByPeriod = new Map<string, number>();
  for (const obs of myrPerUsdMonthly) {
    if (obs.value !== null && Number.isFinite(obs.value)) {
      fxByPeriod.set(obs.period, obs.value);
    }
  }

  const derived: Observation[] = [];
  for (const brent of brentUsd) {
    const fx = fxByPeriod.get(brent.period);
    if (brent.value === null || fx === undefined) continue;
    derived.push({
      seriesId: 'brent_myr_approx',
      period: brent.period,
      value: Number((brent.value * fx).toFixed(2)),
      unit: 'MYR/bbl (approx.)',
      frequency: 'monthly',
    });
  }
  return derived.sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * CPI Year-on-Year inflation:
 * 100 * (index_this_month / index_same_month_previous_year - 1)
 * Joins strictly by YYYY-MM (previous year same month), never by row offset.
 */
export function computeCpiYoY(monthlyIndexObservations: Observation[]): Observation[] {
  const indexByPeriod = new Map<string, number>();
  for (const obs of monthlyIndexObservations) {
    if (obs.value !== null && obs.value > 0) {
      indexByPeriod.set(obs.period, obs.value);
    }
  }

  const yoy: Observation[] = [];
  for (const obs of monthlyIndexObservations) {
    if (obs.value === null) continue;
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(obs.period);
    if (!match) continue;
    const prevYearPeriod = `${Number.parseInt(match[1], 10) - 1}-${match[2]}`;
    const prevValue = indexByPeriod.get(prevYearPeriod);
    if (prevValue === undefined || prevValue <= 0) continue;

    const pct = 100 * (obs.value / prevValue - 1);
    yoy.push({
      seriesId: `${obs.seriesId}_yoy`,
      period: obs.period,
      value: Number(pct.toFixed(2)),
      unit: '% YoY',
      frequency: 'monthly',
    });
  }
  return yoy.sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Period percentage change: 100 * (last_valid / first_valid - 1) with non-zero baseline.
 */
export function computePeriodChangePct(observations: Observation[]): number | null {
  const valid = observations
    .filter((o): o is Observation & { value: number } => o.value !== null && Number.isFinite(o.value))
    .sort((a, b) => a.period.localeCompare(b.period));

  if (valid.length < 2) return null;
  const first = valid[0].value;
  const last = valid[valid.length - 1].value;
  if (first === 0) return null;
  return Number((100 * (last / first - 1)).toFixed(2));
}

/**
 * FX conversion:
 * - foreign_to_myr: amount * myrPerUnit
 * - myr_to_foreign: amount / myrPerUnit
 * Returns null for empty, non-finite, negative amounts, or non-positive rates.
 */
export function convertCurrencyAmount(
  amount: number,
  myrPerUnit: number,
  direction: 'foreign_to_myr' | 'myr_to_foreign'
): number | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (!Number.isFinite(myrPerUnit) || myrPerUnit <= 0) return null;
  return direction === 'foreign_to_myr' ? amount * myrPerUnit : amount / myrPerUnit;
}

/**
 * Matched per-litre price gap: published comparable reference price minus eligible scheme price
 * for the exact same fuel, region, and effective date. Never compares RON97 vs RON95 or different regions.
 */
const COMPARABLE_FUEL_PAIRS: Array<{
  id: string;
  label: string;
  fuel: string;
  region: string;
  scheme: string;
  referenceSeriesId: string;
  eligibleSeriesId: string;
}> = [
  {
    id: 'ron95_budi95_gap',
    label: 'RON95 — BUDI95 vs reference',
    fuel: 'RON95',
    region: 'Malaysia',
    scheme: 'BUDI95',
    referenceSeriesId: 'ron95',
    eligibleSeriesId: 'ron95_budi95',
  },
  {
    id: 'ron95_skps_gap',
    label: 'RON95 — SKPS vs reference',
    fuel: 'RON95',
    region: 'Malaysia',
    scheme: 'SKPS',
    referenceSeriesId: 'ron95',
    eligibleSeriesId: 'ron95_skps',
  },
  {
    id: 'diesel_skds_gap',
    label: 'Diesel — SKDS vs Peninsular reference',
    fuel: 'Diesel',
    region: 'Peninsular Malaysia',
    scheme: 'SKDS',
    referenceSeriesId: 'diesel',
    eligibleSeriesId: 'diesel_skds',
  },
  {
    id: 'diesel_budi_gap',
    label: 'Diesel — BUDI vs Peninsular reference',
    fuel: 'Diesel',
    region: 'Peninsular Malaysia',
    scheme: 'BUDI',
    referenceSeriesId: 'diesel',
    eligibleSeriesId: 'diesel_budi',
  },
];

export function computeLatestFuelPriceGaps(fuelObservations: Observation[]): FuelPriceGapRow[] {
  const bySeriesAndDate = new Map<string, Map<string, number>>();

  for (const obs of fuelObservations) {
    if (obs.value === null || !Number.isFinite(obs.value)) continue;
    let dateMap = bySeriesAndDate.get(obs.seriesId);
    if (!dateMap) {
      dateMap = new Map<string, number>();
      bySeriesAndDate.set(obs.seriesId, dateMap);
    }
    dateMap.set(obs.period, obs.value);
  }

  return COMPARABLE_FUEL_PAIRS.map((pair) => {
    const refMap = bySeriesAndDate.get(pair.referenceSeriesId);
    const eligMap = bySeriesAndDate.get(pair.eligibleSeriesId);

    if (!refMap || !eligMap) {
      return {
        ...pair,
        period: null,
        referencePrice: null,
        eligiblePrice: null,
        gapPerLitre: null,
        unit: 'RM/litre',
        status: 'unavailable',
      };
    }

    const commonDates = Array.from(eligMap.keys())
      .filter((d) => refMap.has(d))
      .sort((a, b) => a.localeCompare(b));

    const latestDate = commonDates[commonDates.length - 1] ?? null;
    if (!latestDate) {
      return {
        ...pair,
        period: null,
        referencePrice: null,
        eligiblePrice: null,
        gapPerLitre: null,
        unit: 'RM/litre',
        status: 'unavailable',
      };
    }

    const refPrice = refMap.get(latestDate)!;
    const eligPrice = eligMap.get(latestDate)!;
    const gap = Number((refPrice - eligPrice).toFixed(2));

    return {
      ...pair,
      period: latestDate,
      referencePrice: refPrice,
      eligiblePrice: eligPrice,
      gapPerLitre: gap,
      unit: 'RM/litre',
      status: 'available',
    };
  });
}

/**
 * Day-weighted monthly retail fuel average for a single fuel series.
 * Carries forward the most recent prior effective price across month boundaries.
 */
function parseIsoDateUtcMs(isoDate: string): number | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(isoDate);
  if (!match) return null;
  return Date.UTC(
    Number.parseInt(match[1], 10),
    Number.parseInt(match[2], 10) - 1,
    Number.parseInt(match[3], 10)
  );
}

const MS_PER_DAY = 86_400_000;

export function computeDayWeightedMonthlyFuel(
  observations: Observation[],
  seriesId: string
): Observation[] {
  const points = observations
    .filter(
      (o): o is Observation & { value: number } =>
        o.seriesId === seriesId && o.value !== null && Number.isFinite(o.value)
    )
    .map((o) => ({ period: o.period, ms: parseIsoDateUtcMs(o.period), value: o.value }))
    .filter((p): p is { period: string; ms: number; value: number } => p.ms !== null)
    .sort((a, b) => a.ms - b.ms);

  if (points.length === 0) return [];

  const firstDate = new Date(points[0].ms);
  const lastDate = new Date(points[points.length - 1].ms);

  const startYear = firstDate.getUTCFullYear();
  const startMonth = firstDate.getUTCMonth();
  const endYear = lastDate.getUTCFullYear();
  const endMonth = lastDate.getUTCMonth();

  const monthly: Observation[] = [];

  let year = startYear;
  let month = startMonth;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const monthStartMs = Date.UTC(year, month, 1);
    const nextMonthStartMs = Date.UTC(year, month + 1, 1);
    const daysInMonth = Math.round((nextMonthStartMs - monthStartMs) / MS_PER_DAY);

    // Find latest effective price on or before monthStartMs (carry across month boundary)
    let activePrice: number | null = null;
    for (const p of points) {
      if (p.ms <= monthStartMs) {
        activePrice = p.value;
      } else {
        break;
      }
    }

    const inMonthChanges = points.filter((p) => p.ms > monthStartMs && p.ms < nextMonthStartMs);

    let weightedSum = 0;
    let coveredDays = 0;
    let cursorMs = monthStartMs;

    for (const change of inMonthChanges) {
      if (activePrice !== null) {
        const spanDays = Math.round((change.ms - cursorMs) / MS_PER_DAY);
        weightedSum += activePrice * spanDays;
        coveredDays += spanDays;
      }
      activePrice = change.value;
      cursorMs = change.ms;
    }

    if (activePrice !== null) {
      const remainingDays = Math.round((nextMonthStartMs - cursorMs) / MS_PER_DAY);
      weightedSum += activePrice * remainingDays;
      coveredDays += remainingDays;
    }

    if (coveredDays > 0 && coveredDays <= daysInMonth) {
      const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
      monthly.push({
        seriesId: `${seriesId}_monthly_weighted`,
        period: ym,
        value: Number((weightedSum / coveredDays).toFixed(3)),
        unit: 'RM/litre (day-weighted)',
        frequency: 'monthly',
      });
    }

    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }

  return monthly;
}

/**
 * Return standard display unit multiplier for MYR exchange rate quotations.
 * Small-denomination currencies are displayed per 100 or per 1,000 units so values are readable.
 */
const PER_100_CURRENCIES = new Set([
  'JPY',
  'KRW',
  'THB',
  'TWD',
  'PHP',
  'INR',
  'PKR',
  'NPR',
  'EGP',
]);

const PER_1000_CURRENCIES = new Set(['IDR', 'VND', 'KHR', 'MMK']);

export function getCurrencyDisplayUnit(code: string): number {
  const upper = code.toUpperCase();
  if (PER_1000_CURRENCIES.has(upper)) return 1000;
  if (PER_100_CURRENCIES.has(upper)) return 100;
  return 1;
}

/**
 * Compute arithmetic mean of all finite non-null observations.
 */
export function computeHistoricalAverage(observations: Observation[]): number | null {
  const values = observations
    .map((o) => o.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Number((sum / values.length).toFixed(2));
}

/**
 * Filter observations to a trailing window of years or a specific calendar year.
 */
export function filterObservationsByRange(
  observations: Observation[],
  range: '1Y' | '3Y' | '5Y' | 'ALL' | string
): Observation[] {
  const valid = observations.filter((o) => o.value !== null).sort((a, b) => a.period.localeCompare(b.period));
  if (valid.length === 0 || range === 'ALL') return valid;

  if (/^\d{4}$/.test(range)) {
    return valid.filter((o) => o.period.startsWith(`${range}-`));
  }

  const latestPeriod = valid[valid.length - 1].period;
  const latestMatch = /^(\d{4})-(0[1-9]|1[0-2])/.exec(latestPeriod);
  if (!latestMatch) return valid;

  const latestYear = Number.parseInt(latestMatch[1], 10);
  const latestMonth = Number.parseInt(latestMatch[2], 10);

  const yearsBack = range === '1Y' ? 1 : range === '3Y' ? 3 : range === '5Y' ? 5 : 0;
  if (yearsBack === 0) return valid;

  const cutoffPeriod = `${latestYear - yearsBack}-${String(latestMonth).padStart(2, '0')}`;
  return valid.filter((o) => o.period >= cutoffPeriod);
}
