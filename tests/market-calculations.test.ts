import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeApproxMyrBrent,
  computeCpiYoY,
  computeDayWeightedMonthlyFuel,
  computeHistoricalAverage,
  computeLatestFuelPriceGaps,
  computePeriodChangePct,
  convertCurrencyAmount,
  deriveAvailableYears,
  getCurrencyDisplayUnit,
  parseNullableNumber,
  parseWorldBankMonthPeriod,
  toYearMonth,
} from '../app/lib/market/calculations';
import type { Observation } from '../app/lib/market/types';

test('parseWorldBankMonthPeriod parses YYYYM01..12 and rejects invalid', () => {
  assert.equal(parseWorldBankMonthPeriod('2026M11'), '2026-11');
  assert.equal(parseWorldBankMonthPeriod('1960M01'), '1960-01');
  assert.equal(parseWorldBankMonthPeriod('2026M13'), null);
  assert.equal(parseWorldBankMonthPeriod('Updated on Dec 2026'), null);
});

test('toYearMonth preserves YYYY-MM without timezone drift', () => {
  assert.equal(toYearMonth('2026-01-01'), '2026-01');
  assert.equal(toYearMonth('2026-12-31'), '2026-12');
  assert.equal(toYearMonth('bad'), null);
});

test('parseNullableNumber handles World Bank ellipsis and empty markers', () => {
  assert.equal(parseNullableNumber('…'), null);
  assert.equal(parseNullableNumber('...'), null);
  assert.equal(parseNullableNumber(''), null);
  assert.equal(parseNullableNumber('95.3'), 95.3);
  assert.equal(parseNullableNumber(0), 0);
});

test('computeApproxMyrBrent multiplies matching YYYY-MM periods only', () => {
  const brent: Observation[] = [
    { seriesId: 'brent_usd', period: '2026-10', value: 100, unit: 'USD/bbl', frequency: 'monthly' },
    { seriesId: 'brent_usd', period: '2026-11', value: 90, unit: 'USD/bbl', frequency: 'monthly' },
    { seriesId: 'brent_usd', period: '2026-12', value: null, unit: 'USD/bbl', frequency: 'monthly' },
  ];
  const fx: Observation[] = [
    { seriesId: 'USD', period: '2026-10', value: 4.1, unit: 'MYR per USD', frequency: 'monthly' },
  ];
  const res = computeApproxMyrBrent(brent, fx);
  assert.equal(res.length, 1);
  assert.equal(res[0].period, '2026-10');
  assert.equal(res[0].value, 410);
});

test('computeCpiYoY joins strictly on same month previous year even with gaps', () => {
  const obs: Observation[] = [
    { seriesId: 'cpi_07', period: '2025-08', value: 100, unit: 'Index', frequency: 'monthly' },
    // Missing 2025-09 intentionally
    { seriesId: 'cpi_07', period: '2025-10', value: 100, unit: 'Index', frequency: 'monthly' },
    { seriesId: 'cpi_07', period: '2026-09', value: 105, unit: 'Index', frequency: 'monthly' },
    { seriesId: 'cpi_07', period: '2026-10', value: 104, unit: 'Index', frequency: 'monthly' },
  ];
  const yoy = computeCpiYoY(obs);
  assert.equal(yoy.length, 1);
  assert.equal(yoy[0].period, '2026-10');
  assert.equal(yoy[0].value, 4);
});

test('computePeriodChangePct guards zero baseline', () => {
  const zeroBase: Observation[] = [
    { seriesId: 'x', period: '2026-01', value: 0, unit: 'u', frequency: 'monthly' },
    { seriesId: 'x', period: '2026-02', value: 10, unit: 'u', frequency: 'monthly' },
  ];
  assert.equal(computePeriodChangePct(zeroBase), null);

  const normal: Observation[] = [
    { seriesId: 'x', period: '2026-01', value: 80, unit: 'u', frequency: 'monthly' },
    { seriesId: 'x', period: '2026-02', value: 100, unit: 'u', frequency: 'monthly' },
  ];
  assert.equal(computePeriodChangePct(normal), 25);
});

test('convertCurrencyAmount respects direction and rejects negative/invalid inputs', () => {
  assert.equal(convertCurrencyAmount(100, 4.2, 'foreign_to_myr'), 420);
  assert.equal(convertCurrencyAmount(420, 4.2, 'myr_to_foreign'), 100);
  assert.equal(convertCurrencyAmount(-5, 4.2, 'foreign_to_myr'), null);
  assert.equal(convertCurrencyAmount(100, 0, 'myr_to_foreign'), null);
});

test('computeLatestFuelPriceGaps matches same fuel/date/scheme and marks missing unavailable', () => {
  const obs: Observation[] = [
    { seriesId: 'ron95', period: '2026-12-10', value: 3.42, unit: 'RM/litre', frequency: 'weekly' },
    { seriesId: 'ron95_budi95', period: '2026-12-10', value: 1.99, unit: 'RM/litre', frequency: 'weekly' },
    { seriesId: 'ron97', period: '2026-12-10', value: 3.75, unit: 'RM/litre', frequency: 'weekly' },
  ];
  const gaps = computeLatestFuelPriceGaps(obs);
  const budi = gaps.find((g) => g.id === 'ron95_budi95_gap');
  const skds = gaps.find((g) => g.id === 'diesel_skds_gap');
  assert.equal(budi?.status, 'available');
  assert.equal(budi?.gapPerLitre, 1.43);
  assert.equal(skds?.status, 'unavailable');
  assert.equal(skds?.gapPerLitre, null);
});

test('computeDayWeightedMonthlyFuel carries prior effective price across month boundary', () => {
  // Effective 2026-03-26: 2.00; Effective 2026-04-16: 3.00
  // April has 30 days: 15 days at 2.00 (Apr 1..15) + 15 days at 3.00 (Apr 16..30) = 2.500
  const obs: Observation[] = [
    { seriesId: 'ron95', period: '2026-03-26', value: 2.0, unit: 'RM/litre', frequency: 'weekly' },
    { seriesId: 'ron95', period: '2026-04-16', value: 3.0, unit: 'RM/litre', frequency: 'weekly' },
  ];
  const monthly = computeDayWeightedMonthlyFuel(obs, 'ron95');
  const apr = monthly.find((m) => m.period === '2026-04');
  assert.equal(apr?.value, 2.5);
});

test('deriveAvailableYears includes 2026 and future years dynamically without nulls', () => {
  const obs: Observation[] = [
    { seriesId: 'a', period: '2025-12', value: 1, unit: 'u', frequency: 'monthly' },
    { seriesId: 'a', period: '2026-01', value: 2, unit: 'u', frequency: 'monthly' },
    { seriesId: 'a', period: '2027-01', value: null, unit: 'u', frequency: 'monthly' },
    { seriesId: 'a', period: '2028-02', value: 3, unit: 'u', frequency: 'monthly' },
  ];
  assert.deepEqual(deriveAvailableYears(obs), [2025, 2026, 2028]);
});

test('getCurrencyDisplayUnit scales small-unit currencies cleanly', () => {
  assert.equal(getCurrencyDisplayUnit('USD'), 1);
  assert.equal(getCurrencyDisplayUnit('JPY'), 100);
  assert.equal(getCurrencyDisplayUnit('KRW'), 100);
  assert.equal(getCurrencyDisplayUnit('IDR'), 1000);
});

test('computeHistoricalAverage ignores nulls and averages valid values', () => {
  const obs: Observation[] = [
    { seriesId: 'x', period: '2024-01', value: 2, unit: '%', frequency: 'monthly' },
    { seriesId: 'x', period: '2024-02', value: null, unit: '%', frequency: 'monthly' },
    { seriesId: 'x', period: '2024-03', value: 4, unit: '%', frequency: 'monthly' },
  ];
  assert.equal(computeHistoricalAverage(obs), 3);
  assert.equal(computeHistoricalAverage([]), null);
});
