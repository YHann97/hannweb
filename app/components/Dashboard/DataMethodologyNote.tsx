'use client';

import React, { useState } from 'react';
import type { DashboardMarketPayload, DatasetResult } from '@/app/lib/market/types';

function formatIsoShort(iso: string | null): string {
  if (!iso) return 'Unavailable';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function getLatestPeriod(ds: DatasetResult): string {
  const valid = ds.observations.filter((o) => o.value !== null);
  if (valid.length === 0) return 'Unavailable';
  return valid[valid.length - 1].period;
}

export default function DataMethodologyNote({
  payload,
}: {
  payload: DashboardMarketPayload;
}) {
  const [open, setOpen] = useState(false);
  const datasets = [
    payload.brent,
    payload.fuel,
    payload.monthlyFx,
    payload.cpiTransport,
    payload.ipiCrudeOil,
  ];

  return (
    <section className="mt-8 border border-stone-200 rounded-2xl bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors"
      >
        <span>Data sources, licences &amp; methodology</span>
        <span className="text-stone-400">{open ? 'Hide' : 'Show'}</span>
      </button>

      {open && (
        <div className="px-5 pb-5 pt-1 border-t border-stone-100 text-xs text-stone-600 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-400">
                  <th className="py-2 pr-4 font-medium">Dataset</th>
                  <th className="py-2 pr-4 font-medium">Latest observation</th>
                  <th className="py-2 pr-4 font-medium">Source updated</th>
                  <th className="py-2 pr-4 font-medium">App retrieved</th>
                  <th className="py-2 font-medium">Status &amp; licence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {datasets.map((ds) => (
                  <tr key={ds.datasetId}>
                    <td className="py-2 pr-4 font-medium text-stone-800">
                      <a
                        href={ds.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-stone-300 hover:decoration-stone-800"
                      >
                        {ds.title}
                      </a>
                      <div className="text-[11px] font-normal text-stone-400">
                        {ds.sourceLabel}
                      </div>
                    </td>
                    <td className="py-2 pr-4 tabular-nums">{getLatestPeriod(ds)}</td>
                    <td className="py-2 pr-4">{ds.sourceUpdatedAt ?? 'Not published'}</td>
                    <td className="py-2 pr-4 tabular-nums">{formatIsoShort(ds.retrievedAt)}</td>
                    <td className="py-2">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase mr-2 ${
                          ds.status === 'ok'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ds.status === 'stale'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {ds.status}
                      </span>
                      <a
                        href={ds.licenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-stone-300 hover:decoration-stone-800"
                      >
                        {ds.licence}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 text-[11px] text-stone-500 leading-relaxed">
            <p>
              <strong>Approximate MYR Brent benchmark:</strong> Monthly USD/bbl multiplied by the
              monthly average MYR/USD rate for the same month. Because the product of monthly
              averages is not the exact average of daily converted prices, it is labelled
              approximate.
            </p>
            <p>
              <strong>Price gap per litre:</strong> Published reference retail price minus eligible
              scheme price on the exact same fuel, region, and effective date. Unmatched fuels or
              regions are never compared.
            </p>
            <p>
              <strong>Transport &amp; Daily FX:</strong> Bus arrivals use the existing{' '}
              <code>arrivelah2.busrouter.sg</code> / <code>data.busrouter.sg</code> feeds (60s
              polling). Daily 11:30 MYR rates use the existing{' '}
              <code>exchangerates_daily_1130</code> feed from <code>data.gov.my</code> and remain
              separate from monthly analytical series.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
