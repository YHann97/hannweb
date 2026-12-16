'use client';

import React, { useMemo, useState } from 'react';
import DashboardChart from './DashboardChart';
import {
  computeApproxMyrBrent,
  computeCpiYoY,
  computeDayWeightedMonthlyFuel,
  computeHistoricalAverage,
  computeLatestFuelPriceGaps,
  computePeriodChangePct,
  deriveAvailableYears,
  filterObservationsByRange,
} from '@/app/lib/market/calculations';
import { FUEL_SERIES_META } from '@/app/lib/market/config';
import type { DashboardMarketPayload, DatasetResult, Observation } from '@/app/lib/market/types';

interface OilFuelSectionProps {
  payload: DashboardMarketPayload;
  onRetryRefresh: () => void;
  isRefreshing: boolean;
}

function StatusBadge({ dataset, onRetry, isRefreshing }: { dataset: DatasetResult; onRetry: () => void; isRefreshing: boolean }) {
  if (dataset.status === 'ok') return null;
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs mb-4 ${
        dataset.status === 'stale'
          ? 'bg-amber-50 border border-amber-200 text-amber-800'
          : 'bg-red-50 border border-red-200 text-red-800'
      }`}
    >
      <span>
        {dataset.status === 'stale'
          ? `Showing cached snapshot from ${dataset.lastSuccessfulFetchAt?.slice(0, 10) ?? 'earlier'} (refresh failed).`
          : `Dataset currently unavailable${dataset.errorMessage ? `: ${dataset.errorMessage}` : '.'}`}
      </span>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRefreshing}
        className="px-2.5 py-1 rounded-lg bg-white border border-current/20 font-medium hover:bg-stone-50 disabled:opacity-50"
      >
        {isRefreshing ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}

export default function OilFuelSection({
  payload,
  onRetryRefresh,
  isRefreshing,
}: OilFuelSectionProps) {
  const [brentCurrency, setBrentCurrency] = useState<'USD' | 'MYR'>('USD');
  const [brentRange, setBrentRange] = useState<string>('5Y');
  const [fuelView, setFuelView] = useState<'weekly' | 'monthly'>('weekly');

  const monthlyUsdSeries = useMemo(
    () => payload.monthlyFx.observations.filter((o) => o.seriesId === 'USD'),
    [payload.monthlyFx.observations]
  );

  const brentMyrSeries = useMemo(
    () => computeApproxMyrBrent(payload.brent.observations, monthlyUsdSeries),
    [payload.brent.observations, monthlyUsdSeries]
  );

  const activeBrentRaw = brentCurrency === 'USD' ? payload.brent.observations : brentMyrSeries;

  const availableBrentYears = useMemo(() => {
    const years = deriveAvailableYears(activeBrentRaw);
    return years.slice(-3).reverse(); // Most recent 3 published years (e.g. 2026, 2025, 2024)
  }, [activeBrentRaw]);

  const filteredBrent = useMemo(
    () => filterObservationsByRange(activeBrentRaw, brentRange),
    [activeBrentRaw, brentRange]
  );

  const brentChartPoints = useMemo(
    () =>
      filteredBrent
        .filter((o): o is Observation & { value: number } => o.value !== null)
        .map((o) => ({ period: o.period, value: o.value })),
    [filteredBrent]
  );

  const brentPeriodChange = useMemo(
    () => computePeriodChangePct(filteredBrent),
    [filteredBrent]
  );

  // Latest published Malaysian fuel prices grouped cleanly by series
  const latestFuelBySeries = useMemo(() => {
    const map = new Map<string, Observation>();
    for (const obs of payload.fuel.observations) {
      if (obs.value === null) continue;
      const existing = map.get(obs.seriesId);
      if (!existing || obs.period > existing.period) {
        map.set(obs.seriesId, obs);
      }
    }
    return Array.from(map.entries()).map(([seriesId, obs]) => ({
      seriesId,
      obs,
      meta: FUEL_SERIES_META[seriesId] ?? {
        label: seriesId,
        fuel: seriesId,
        region: obs.region ?? 'Malaysia',
        scheme: obs.scheme ?? 'Published series',
      },
    }));
  }, [payload.fuel.observations]);

  const monthlyFuelSummary = useMemo(() => {
    return latestFuelBySeries.map(({ seriesId, meta }) => {
      const monthly = computeDayWeightedMonthlyFuel(payload.fuel.observations, seriesId);
      const latest = monthly[monthly.length - 1] ?? null;
      return { seriesId, meta, latest };
    });
  }, [latestFuelBySeries, payload.fuel.observations]);

  const priceGaps = useMemo(
    () => computeLatestFuelPriceGaps(payload.fuel.observations),
    [payload.fuel.observations]
  );

  // Economic context: CPI Transport YoY & IPI Crude Oil ("061", abs)
  const cpiYoY = useMemo(
    () => computeCpiYoY(payload.cpiTransport.observations),
    [payload.cpiTransport.observations]
  );
  const latestCpiYoY = cpiYoY[cpiYoY.length - 1] ?? null;
  const historicalCpiYoYAvg = useMemo(() => computeHistoricalAverage(cpiYoY), [cpiYoY]);
  const cpiFirstYear = cpiYoY[0]?.period.slice(0, 4) ?? null;

  const latestCpiIndex = useMemo(() => {
    const valid = payload.cpiTransport.observations.filter((o) => o.value !== null);
    return valid[valid.length - 1] ?? null;
  }, [payload.cpiTransport.observations]);

  const latestIpi = useMemo(() => {
    const valid = payload.ipiCrudeOil.observations.filter((o) => o.value !== null);
    return valid[valid.length - 1] ?? null;
  }, [payload.ipiCrudeOil.observations]);

  const historicalIpiAvg = useMemo(
    () => computeHistoricalAverage(payload.ipiCrudeOil.observations),
    [payload.ipiCrudeOil.observations]
  );
  const ipiFirstYear = useMemo(() => {
    const valid = payload.ipiCrudeOil.observations.filter((o) => o.value !== null);
    return valid[0]?.period.slice(0, 4) ?? null;
  }, [payload.ipiCrudeOil.observations]);

  const cpiRange = useMemo(() => {
    const vals = cpiYoY.map((o) => o.value).filter((v): v is number => v !== null && Number.isFinite(v));
    if (vals.length === 0) return null;
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [cpiYoY]);

  const ipiRange = useMemo(() => {
    const vals = payload.ipiCrudeOil.observations
      .map((o) => o.value)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    if (vals.length === 0) return null;
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [payload.ipiCrudeOil.observations]);

  const ipi1YChange = useMemo(() => {
    const recent = filterObservationsByRange(payload.ipiCrudeOil.observations, '1Y');
    return computePeriodChangePct(recent);
  }, [payload.ipiCrudeOil.observations]);

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Prominent Brent Crude Chart Card */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
              Brent Crude Oil
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              {brentCurrency === 'USD'
                ? 'Monthly actual price in USD/barrel • World Bank Pink Sheet'
                : 'Approximate monthly MYR/barrel (USD/bbl × monthly avg MYR/USD)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Unit toggle */}
            <div className="inline-flex rounded-xl border border-stone-200 p-0.5 bg-stone-50">
              {(['USD', 'MYR'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setBrentCurrency(curr)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    brentCurrency === curr
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {curr === 'USD' ? 'USD/bbl' : 'MYR/bbl (approx.)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <StatusBadge dataset={payload.brent} onRetry={onRetryRefresh} isRefreshing={isRefreshing} />

        {/* Period filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Brent time range">
            {['1Y', '3Y', '5Y', 'ALL', ...availableBrentYears.map(String)].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setBrentRange(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  brentRange === r
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {brentPeriodChange !== null && (
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                brentPeriodChange > 0
                  ? 'bg-red-50 text-red-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {brentPeriodChange >= 0 ? '+' : ''}
              {brentPeriodChange.toFixed(1)}% vs period start
            </span>
          )}
        </div>

        <DashboardChart
          title="Brent Crude Oil"
          points={brentChartPoints}
          unit={brentCurrency === 'USD' ? 'USD/bbl' : 'MYR/bbl (approx.)'}
          outcomeDirection="lower_is_good"
          valueDecimals={2}
          emptyMessage={`No Brent observations published for ${brentRange}.`}
        />

        <div className="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
          <span>
            Source updated: {payload.brent.sourceUpdatedAt ?? 'Not published'}
          </span>
          <a
            href={payload.brent.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-stone-600 underline decoration-stone-300 hover:decoration-stone-800"
          >
            World Bank Commodity Markets ↗
          </a>
        </div>
      </section>

      {/* 2. Malaysian Retail Fuel Prices & Price Gap per Litre */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 h-full bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
                Malaysian Retail Fuel Prices
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Published pump levels (RM/litre) separated by scheme &amp; region
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-stone-200 p-0.5 bg-stone-50">
              {(['weekly', 'monthly'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFuelView(mode)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    fuelView === mode
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {mode === 'weekly' ? 'Latest effective' : 'Monthly avg'}
                </button>
              ))}
            </div>
          </div>

          <StatusBadge dataset={payload.fuel} onRetry={onRetryRefresh} isRefreshing={isRefreshing} />

          {latestFuelBySeries.length === 0 ? (
            <p className="text-sm text-stone-500 py-8 text-center">No fuel price records available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-400">
                    <th className="py-2 pr-3 font-medium">Fuel / Scheme</th>
                    <th className="py-2 pr-3 font-medium">Region</th>
                    <th className="py-2 pr-3 font-medium text-right">
                      {fuelView === 'weekly' ? 'RM/L' : 'Day-wtd RM/L'}
                    </th>
                    <th className="py-2 font-medium text-right">Period</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {fuelView === 'weekly'
                    ? latestFuelBySeries.map(({ seriesId, obs, meta }) => (
                        <tr key={seriesId}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-stone-900">{meta.label}</div>
                            <div className="text-[11px] text-stone-400">{meta.scheme}</div>
                          </td>
                          <td className="py-2.5 pr-3 text-xs text-stone-600">{meta.region}</td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-stone-900 tabular-nums">
                            {obs.value !== null ? obs.value.toFixed(2) : '—'}
                          </td>
                          <td className="py-2.5 text-right text-xs text-stone-500 tabular-nums">
                            {obs.period}
                          </td>
                        </tr>
                      ))
                    : monthlyFuelSummary.map(({ seriesId, meta, latest }) => (
                        <tr key={seriesId}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-stone-900">{meta.label}</div>
                            <div className="text-[11px] text-stone-400">{meta.scheme}</div>
                          </td>
                          <td className="py-2.5 pr-3 text-xs text-stone-600">{meta.region}</td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-stone-900 tabular-nums">
                            {latest?.value !== null && latest?.value !== undefined
                              ? latest.value.toFixed(2)
                              : '—'}
                          </td>
                          <td className="py-2.5 text-right text-xs text-stone-500 tabular-nums">
                            {latest?.period ?? '—'}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          )}

          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 flex justify-between items-center text-[11px] text-stone-400">
            <span>Series type: level only</span>
            <a
              href={payload.fuel.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-600 underline decoration-stone-300 hover:decoration-stone-800"
            >
              data.gov.my fuelprice ↗
            </a>
          </div>
        </section>

        {/* 3. Supporting Per-Litre Price Gap Table */}
        <section className="lg:col-span-5 h-full bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
                Price gap per litre
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Eligible scheme pump price vs published reference on matching fuel, region &amp; date
              </p>
            </div>

            <div className="space-y-3.5">
              {priceGaps.map((row) => {
                const isAvail =
                  row.status === 'available' &&
                  row.referencePrice !== null &&
                  row.eligiblePrice !== null &&
                  row.gapPerLitre !== null &&
                  row.referencePrice > 0;

                const eligiblePct = isAvail
                  ? Math.max(0, Math.min(100, (row.eligiblePrice! / row.referencePrice!) * 100))
                  : 0;
                const gapPct = isAvail
                  ? Math.max(0, Math.min(100, (row.gapPerLitre! / row.referencePrice!) * 100))
                  : 0;

                // 3-tier fiscal subsidy burden: <=20% green, 20-50% muted amber, >50% red
                const gapTier =
                  gapPct > 50
                    ? {
                        text: 'text-red-600',
                        subtext: 'text-red-600/80',
                        bar: 'bg-red-500/75',
                      }
                    : gapPct > 20
                      ? {
                          text: 'text-amber-700',
                          subtext: 'text-amber-700/80',
                          bar: 'bg-amber-400/75',
                        }
                      : {
                          text: 'text-emerald-700',
                          subtext: 'text-emerald-700/80',
                          bar: 'bg-emerald-500/70',
                        };

                return (
                  <div
                    key={row.id}
                    className="p-3.5 rounded-xl border border-stone-200/80 bg-stone-50/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-900">{row.label}</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {row.region} {row.period ? `• Effective ${row.period}` : ''}
                        </div>
                      </div>
                      {isAvail ? (
                        <div className="text-right shrink-0">
                          <div className={`text-base font-semibold tabular-nums ${gapTier.text}`}>
                            RM {row.gapPerLitre!.toFixed(2)}/L
                          </div>
                          <div className={`text-[10px] font-medium tabular-nums ${gapTier.subtext}`}>
                            {gapPct.toFixed(1)}% below ref
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-stone-400">Unavailable</span>
                      )}
                    </div>

                    {isAvail && (
                      <div className="mt-3">
                        <div
                          className="h-2 w-full rounded-full bg-stone-200 overflow-hidden flex"
                          role="img"
                          aria-label={`Eligible price RM ${row.eligiblePrice!.toFixed(2)} vs reference RM ${row.referencePrice!.toFixed(2)} (${gapPct.toFixed(1)}% price gap)`}
                        >
                          <div
                            className="h-full bg-stone-800"
                            style={{ width: `${eligiblePct}%` }}
                          />
                          <div
                            className={`h-full ${gapTier.bar}`}
                            style={{ width: `${gapPct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums">
                          <span className="text-stone-700">
                            <span className="inline-block w-2 h-2 rounded-full bg-stone-800 mr-1 align-middle" />
                            Eligible: <strong>RM {row.eligiblePrice!.toFixed(2)}</strong>
                          </span>
                          <span className="text-stone-500">
                            Reference: <strong>RM {row.referencePrice!.toFixed(2)}</strong>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 4. Compact Economic Context Strip (CPI Transport & IPI Crude Oil) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-stone-900">
              Transport CPI Inflation
            </h3>
            <p className="text-[11px] text-stone-400 mt-0.5">MCOICOP 07 • Year-on-year</p>
            <StatusBadge dataset={payload.cpiTransport} onRetry={onRetryRefresh} isRefreshing={isRefreshing} />

            {(() => {
              const latestVal = latestCpiYoY?.value ?? null;
              const delta =
                latestVal !== null && historicalCpiYoYAvg !== null
                  ? Number((latestVal - historicalCpiYoYAvg).toFixed(2))
                  : null;
              const isAboveAvg = delta !== null && delta > 0;

              const avgPos =
                cpiRange && historicalCpiYoYAvg !== null && cpiRange.max > cpiRange.min
                  ? ((historicalCpiYoYAvg - cpiRange.min) / (cpiRange.max - cpiRange.min)) * 100
                  : null;
              const latestPos =
                cpiRange && latestVal !== null && cpiRange.max > cpiRange.min
                  ? ((latestVal - cpiRange.min) / (cpiRange.max - cpiRange.min)) * 100
                  : null;

              return (
                <>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <span
                      className={`text-2xl font-semibold tabular-nums ${
                        delta !== null
                          ? isAboveAvg
                            ? 'text-red-600'
                            : 'text-emerald-600'
                          : 'text-stone-900'
                      }`}
                    >
                      {latestVal !== null
                        ? `${latestVal >= 0 ? '+' : ''}${latestVal.toFixed(2)}%`
                        : 'Unavailable'}
                    </span>
                    {delta !== null && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                          isAboveAvg
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {delta >= 0 ? '+' : ''}
                        {delta.toFixed(2)} pp vs avg
                      </span>
                    )}
                    <span className="text-xs text-stone-400 tabular-nums">
                      ({latestCpiYoY?.period ?? '—'})
                    </span>
                  </div>

                  {avgPos !== null && latestPos !== null && cpiRange && (
                    <div className="mt-3.5">
                      <div className="relative h-2 rounded-full bg-stone-100">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-stone-500 rounded-full"
                          style={{ left: `${Math.max(2, Math.min(98, avgPos))}%` }}
                          title={`Historical average: ${historicalCpiYoYAvg?.toFixed(2)}%`}
                        />
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                            isAboveAvg ? 'bg-red-600' : 'bg-emerald-600'
                          }`}
                          style={{ left: `${Math.max(2, Math.min(98, latestPos))}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-400 tabular-nums">
                        <span>Min {cpiRange.min.toFixed(1)}%</span>
                        <span className="text-stone-600 font-medium">
                          Avg {historicalCpiYoYAvg! >= 0 ? '+' : ''}
                          {historicalCpiYoYAvg!.toFixed(2)}% ({cpiFirstYear}–{latestCpiYoY?.period.slice(0, 4)})
                        </span>
                        <span>Max {cpiRange.max.toFixed(1)}%</span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <p className="text-[11px] text-stone-500 mt-3 pt-2.5 border-t border-stone-100">
            Index level: {latestCpiIndex?.value?.toFixed(1) ?? '—'} (2010=100) •{' '}
            <a
              href={payload.cpiTransport.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-stone-300 hover:decoration-stone-800"
            >
              OpenDOSM CPI ↗
            </a>
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-stone-900">
              Crude Oil Production Index
            </h3>
            <p className="text-[11px] text-stone-400 mt-0.5">MSIC 061 • Output index</p>
            <StatusBadge dataset={payload.ipiCrudeOil} onRetry={onRetryRefresh} isRefreshing={isRefreshing} />

            {(() => {
              const latestVal = latestIpi?.value ?? null;
              const delta =
                latestVal !== null && historicalIpiAvg !== null
                  ? Number((latestVal - historicalIpiAvg).toFixed(1))
                  : null;
              const isGood = delta !== null && delta >= 0;

              const avgPos =
                ipiRange && historicalIpiAvg !== null && ipiRange.max > ipiRange.min
                  ? ((historicalIpiAvg - ipiRange.min) / (ipiRange.max - ipiRange.min)) * 100
                  : null;
              const latestPos =
                ipiRange && latestVal !== null && ipiRange.max > ipiRange.min
                  ? ((latestVal - ipiRange.min) / (ipiRange.max - ipiRange.min)) * 100
                  : null;

              return (
                <>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <span
                      className={`text-2xl font-semibold tabular-nums ${
                        delta !== null
                          ? isGood
                            ? 'text-emerald-600'
                            : 'text-red-600'
                          : 'text-stone-900'
                      }`}
                    >
                      {latestVal !== null ? latestVal.toFixed(1) : 'Unavailable'}
                    </span>
                    {delta !== null && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                          isGood
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {delta >= 0 ? '+' : ''}
                        {delta.toFixed(1)} pts vs avg
                      </span>
                    )}
                    <span className="text-xs text-stone-400 tabular-nums">
                      ({latestIpi?.period ?? '—'})
                    </span>
                  </div>

                  {avgPos !== null && latestPos !== null && ipiRange && (
                    <div className="mt-3.5">
                      <div className="relative h-2 rounded-full bg-stone-100">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-stone-500 rounded-full"
                          style={{ left: `${Math.max(2, Math.min(98, avgPos))}%` }}
                          title={`Historical average: ${historicalIpiAvg?.toFixed(1)}`}
                        />
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                            isGood ? 'bg-emerald-600' : 'bg-red-600'
                          }`}
                          style={{ left: `${Math.max(2, Math.min(98, latestPos))}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-400 tabular-nums">
                        <span>Min {ipiRange.min.toFixed(1)}</span>
                        <span className="text-stone-600 font-medium">
                          Avg {historicalIpiAvg!.toFixed(1)} ({ipiFirstYear}–{latestIpi?.period.slice(0, 4)})
                        </span>
                        <span>Max {ipiRange.max.toFixed(1)}</span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <p className="text-[11px] text-stone-500 mt-3 pt-2.5 border-t border-stone-100">
            Not seasonally adjusted
            {ipi1YChange !== null
              ? ` • ${ipi1YChange >= 0 ? '+' : ''}${ipi1YChange.toFixed(1)}% vs 1Y start`
              : ''}{' '}
            •{' '}
            <a
              href={payload.ipiCrudeOil.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-stone-300 hover:decoration-stone-800"
            >
              OpenDOSM IPI ↗
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
