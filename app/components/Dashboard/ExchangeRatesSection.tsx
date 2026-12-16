'use client';

import React, { useMemo, useState } from 'react';
import ForexBoard, { CURRENCY_META, type DailyFxSnapshot } from '../Forex/Forex';
import DashboardChart from './DashboardChart';
import {
  computePeriodChangePct,
  convertCurrencyAmount,
  deriveAvailableYears,
  filterObservationsByRange,
  getCurrencyDisplayUnit,
} from '@/app/lib/market/calculations';
import { VERIFIED_MONTHLY_FX_CURRENCIES } from '@/app/lib/market/config';
import type { DashboardMarketPayload, Observation } from '@/app/lib/market/types';

interface ExchangeRatesSectionProps {
  payload: DashboardMarketPayload;
  thirdCurrency: string;
  onThirdCurrencyChange: (code: string) => void;
  onRetryRefresh: () => void;
  isRefreshing: boolean;
}

export default function ExchangeRatesSection({
  payload,
  thirdCurrency,
  onThirdCurrencyChange,
  onRetryRefresh,
  isRefreshing,
}: ExchangeRatesSectionProps) {
  const [chartCurrency, setChartCurrency] = useState<string>('USD');
  const [chartRange, setChartRange] = useState<string>('5Y');

  // Daily snapshot captured from reused Daily Mid-Rate board
  const [dailySnapshot, setDailySnapshot] = useState<DailyFxSnapshot | null>(null);

  // Converter state
  const [convCurrency, setConvCurrency] = useState<string>('USD');
  const [convDirection, setConvDirection] = useState<'foreign_to_myr' | 'myr_to_foreign'>(
    'foreign_to_myr'
  );
  const [convAmountInput, setConvAmountInput] = useState<string>('100');

  const availableMonthlyCurrencies = useMemo(() => {
    const codes = new Set<string>();
    for (const obs of payload.monthlyFx.observations) {
      if (obs.value !== null) codes.add(obs.seriesId);
    }
    const pinned: string[] = [...VERIFIED_MONTHLY_FX_CURRENCIES].filter((c) => codes.has(c));
    const rest = Array.from(codes)
      .filter((c) => !pinned.includes(c))
      .sort();
    return [...pinned, ...rest];
  }, [payload.monthlyFx.observations]);

  const handleSelectCurrency = (code: string) => {
    setChartCurrency(code);
    setConvCurrency(code);
  };

  const currencySeries = useMemo(
    () => payload.monthlyFx.observations.filter((o) => o.seriesId === chartCurrency),
    [payload.monthlyFx.observations, chartCurrency]
  );

  const availableYears = useMemo(
    () => deriveAvailableYears(currencySeries).slice(-3).reverse(),
    [currencySeries]
  );

  const filteredSeries = useMemo(
    () => filterObservationsByRange(currencySeries, chartRange),
    [currencySeries, chartRange]
  );

  const chartDisplayUnit = getCurrencyDisplayUnit(chartCurrency);
  const convDisplayUnit = getCurrencyDisplayUnit(convCurrency);

  const chartPoints = useMemo(
    () =>
      filteredSeries
        .filter((o): o is Observation & { value: number } => o.value !== null)
        .map((o) => ({ period: o.period, value: o.value * chartDisplayUnit })),
    [filteredSeries, chartDisplayUnit]
  );

  const chartDecimals = useMemo(() => {
    if (chartPoints.length === 0) return 4;
    const maxVal = Math.max(...chartPoints.map((p) => p.value));
    if (maxVal < 0.05) return 5;
    return 4;
  }, [chartPoints]);

  const periodChange = useMemo(() => computePeriodChangePct(filteredSeries), [filteredSeries]);

  const converterCurrencies = useMemo(() => {
    const merged = new Set<string>(availableMonthlyCurrencies);
    if (dailySnapshot) {
      for (const code of Object.keys(dailySnapshot.rates)) {
        merged.add(code);
      }
    }
    return Array.from(merged).sort();
  }, [dailySnapshot, availableMonthlyCurrencies]);

  const activeConverterRate = useMemo(() => {
    if (dailySnapshot && dailySnapshot.rates[convCurrency] !== undefined) {
      return {
        rate: dailySnapshot.rates[convCurrency],
        source: 'Daily Mid-Rate (BNM 11:30)',
        period: dailySnapshot.lastUpdated,
      };
    }
    const monthly = payload.monthlyFx.observations.filter(
      (o) => o.seriesId === convCurrency && o.value !== null
    );
    const latest = monthly[monthly.length - 1];
    if (latest && latest.value !== null) {
      return {
        rate: latest.value,
        source: 'Monthly average reference rate',
        period: latest.period,
      };
    }
    return null;
  }, [dailySnapshot, convCurrency, payload.monthlyFx.observations]);

  const parsedAmount = useMemo(() => {
    const trimmed = convAmountInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }, [convAmountInput]);

  const convertedValue = useMemo(() => {
    if (parsedAmount === null || !activeConverterRate) return null;
    return convertCurrencyAmount(parsedAmount, activeConverterRate.rate, convDirection);
  }, [parsedAmount, activeConverterRate, convDirection]);

  const chartCurrencyName = CURRENCY_META[chartCurrency]?.name ?? chartCurrency;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch font-sans">
      {/* Daily Mid-Rate Board: top on mobile (order-1), lower-left on desktop (lg:order-2) */}
      <div className="order-1 lg:order-2 lg:col-span-6 h-full">
        <ForexBoard
          embedded
          thirdCurrency={thirdCurrency}
          onThirdCurrencyChange={onThirdCurrencyChange}
          selectedCurrency={chartCurrency}
          onSelectCurrency={handleSelectCurrency}
          onSnapshotLoaded={setDailySnapshot}
        />
      </div>

      {/* Prominent Monthly Analytical FX Chart: second on mobile (order-2), full-width top on desktop (lg:order-1) */}
      <section className="order-2 lg:order-1 lg:col-span-12 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
              Monthly MYR Exchange Rates
            </h2>
            <p className="text-xs text-stone-500 mt-1">{chartCurrencyName}</p>
          </div>

          <div className="flex items-center">
            <select
              aria-label="Select currency for monthly chart"
              value={chartCurrency}
              onChange={(e) => handleSelectCurrency(e.target.value)}
              className="select select-bordered select-sm bg-white text-stone-800 border-stone-200 rounded-xl text-xs font-medium"
            >
              {availableMonthlyCurrencies.map((code) => (
                <option key={code} value={code}>
                  {code} — {CURRENCY_META[code]?.name ?? code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {payload.monthlyFx.status !== 'ok' && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs mb-4 ${
              payload.monthlyFx.status === 'stale'
                ? 'bg-amber-50 border border-amber-200 text-amber-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            <span>
              {payload.monthlyFx.status === 'stale'
                ? `Showing cached monthly FX snapshot from ${payload.monthlyFx.lastSuccessfulFetchAt?.slice(0, 10) ?? 'earlier'}.`
                : 'Monthly FX history is currently unavailable.'}
            </span>
            <button
              type="button"
              onClick={onRetryRefresh}
              disabled={isRefreshing}
              className="px-2.5 py-1 rounded-lg bg-white border border-current/20 font-medium hover:bg-stone-50 disabled:opacity-50"
            >
              {isRefreshing ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="FX time range">
            {['1Y', '3Y', '5Y', 'ALL', ...availableYears.map(String)].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setChartRange(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  chartRange === r
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {periodChange !== null && (
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                periodChange > 0
                  ? 'bg-red-50 text-red-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {periodChange >= 0 ? '+' : ''}
              {periodChange.toFixed(1)}% vs period start
            </span>
          )}
        </div>

        <DashboardChart
          title={`MYR per ${chartDisplayUnit} ${chartCurrency}`}
          points={chartPoints}
          unit={`MYR per ${chartDisplayUnit.toLocaleString('en-MY')} ${chartCurrency}`}
          outcomeDirection="lower_is_good"
          valueDecimals={chartDecimals}
          emptyMessage={`No monthly MYR/${chartCurrency} observations published for ${chartRange}.`}
        />

        <div className="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
          <span>
            Indicator: monthly average (avg) • {availableMonthlyCurrencies.length} BNM currencies
            available
          </span>
          <a
            href={payload.monthlyFx.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-stone-600 underline decoration-stone-300 hover:decoration-stone-800"
          >
            data.gov.my exchangerates ↗
          </a>
        </div>
      </section>

      {/* Currency Converter: third on mobile (order-3), lower-right on desktop (lg:order-3) */}
      <section className="order-3 lg:order-3 lg:col-span-6 h-full bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="mb-4">
            <h3 className="text-xl font-semibold text-stone-900 tracking-tight">
              Currency Converter
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              {activeConverterRate
                ? `BNM Observation: ${activeConverterRate.period}`
                : 'Waiting for rate feed…'}
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-stone-600">Currency</span>
                <select
                  value={convCurrency}
                  onChange={(e) => handleSelectCurrency(e.target.value)}
                  className="select select-bordered select-sm w-full bg-white text-stone-900 border-stone-300"
                >
                  {converterCurrencies.map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCY_META[code]?.name ?? code}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-stone-600">Direction</span>
                <select
                  value={convDirection}
                  onChange={(e) =>
                    setConvDirection(e.target.value as 'foreign_to_myr' | 'myr_to_foreign')
                  }
                  className="select select-bordered select-sm w-full bg-white text-stone-900 border-stone-300"
                >
                  <option value="foreign_to_myr">{convCurrency} → MYR</option>
                  <option value="myr_to_foreign">MYR → {convCurrency}</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-stone-600">
                Amount ({convDirection === 'foreign_to_myr' ? convCurrency : 'MYR'})
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={convAmountInput}
                onChange={(e) => setConvAmountInput(e.target.value)}
                placeholder="Enter amount"
                className="input input-bordered w-full bg-white text-stone-900 border-stone-300 tabular-nums"
              />
            </label>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80">
              <div className="text-[11px] uppercase tracking-wider text-stone-400 font-medium">
                Estimated result ({convDirection === 'foreign_to_myr' ? 'MYR' : convCurrency})
              </div>
              <div className="text-2xl font-semibold text-stone-900 mt-1 tabular-nums">
                {convertedValue !== null
                  ? `${convDirection === 'foreign_to_myr' ? 'MYR ' : `${convCurrency} `}${convertedValue.toLocaleString(
                      'en-MY',
                      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                    )}`
                  : convAmountInput.trim() === ''
                    ? 'Enter an amount'
                    : 'Enter a valid non-negative number'}
              </div>
              {activeConverterRate && (
                <div className="text-[11px] text-stone-500 mt-1.5 tabular-nums">
                  {convDisplayUnit.toLocaleString('en-MY')} {convCurrency} ={' '}
                  {(activeConverterRate.rate * convDisplayUnit).toFixed(4)} MYR
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
