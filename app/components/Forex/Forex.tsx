'use client'
import React, { useState, useEffect, useMemo } from 'react';
import { getCurrencyDisplayUnit } from '@/app/lib/market/calculations';

// --- TYPES ---

export interface DailyFxSnapshot {
  rates: Record<string, number>;
  lastUpdated: string;
  retrievedAt: string;
}

export interface ForexBoardProps {
  thirdCurrency?: string;
  onThirdCurrencyChange?: (code: string) => void;
  selectedCurrency?: string;
  onSelectCurrency?: (code: string) => void;
  onSnapshotLoaded?: (snapshot: DailyFxSnapshot) => void;
  embedded?: boolean;
}

// --- CONSTANTS ---

export const CURRENCY_META: Record<string, { name: string; bg: string; text: string }> = {
  USD: { name: 'United States Dollar', bg: 'bg-[#5D803F]', text: 'text-white' },
  SGD: { name: 'Singapore Dollar', bg: 'bg-[#B92B27]', text: 'text-white' },
  EUR: { name: 'Euro', bg: 'bg-[#2B4F81]', text: 'text-white' },
  CHF: { name: 'Swiss Franc', bg: 'bg-[#D52B1E]', text: 'text-white' },
  GBP: { name: 'British Pound', bg: 'bg-[#00247D]', text: 'text-white' },
  JPY: { name: 'Japanese Yen', bg: 'bg-[#BC002D]', text: 'text-white' },
  CNY: { name: 'Chinese Renminbi', bg: 'bg-[#DE2910]', text: 'text-white' },
  AUD: { name: 'Australian Dollar', bg: 'bg-[#00008B]', text: 'text-white' },
  KRW: { name: 'South Korean Won', bg: 'bg-[#0F64CD]', text: 'text-white' },
  HKD: { name: 'Hong Kong Dollar', bg: 'bg-[#D2232A]', text: 'text-white' },
  THB: { name: 'Thai Baht', bg: 'bg-[#2D2A4A]', text: 'text-white' },
  IDR: { name: 'Indonesian Rupiah', bg: 'bg-[#FF0000]', text: 'text-white' },
  CAD: { name: 'Canadian Dollar', bg: 'bg-[#FF0000]', text: 'text-white' },
  NZD: { name: 'New Zealand Dollar', bg: 'bg-[#00247D]', text: 'text-white' },
  TWD: { name: 'New Taiwan Dollar', bg: 'bg-[#000095]', text: 'text-white' },
  INR: { name: 'Indian Rupee', bg: 'bg-[#138808]', text: 'text-white' },
  PHP: { name: 'Philippine Peso', bg: 'bg-[#0038A8]', text: 'text-white' },
  VND: { name: 'Vietnamese Dong', bg: 'bg-[#DA251D]', text: 'text-white' },
  BND: { name: 'Brunei Dollar', bg: 'bg-[#F7E017]', text: 'text-black' },
  SAR: { name: 'Saudi Riyal', bg: 'bg-[#006C35]', text: 'text-white' },
  AED: { name: 'UAE Dirham', bg: 'bg-[#00732F]', text: 'text-white' },
  PKR: { name: 'Pakistani Rupee', bg: 'bg-[#01411C]', text: 'text-white' },
  NPR: { name: 'Nepalese Rupee', bg: 'bg-[#DC143C]', text: 'text-white' },
  KHR: { name: 'Cambodian Riel', bg: 'bg-[#032EA1]', text: 'text-white' },
  MMK: { name: 'Myanmar Kyat', bg: 'bg-[#34B233]', text: 'text-white' },
  EGP: { name: 'Egyptian Pound', bg: 'bg-[#CE1126]', text: 'text-white' },
  XDR: { name: 'IMF Special Drawing Rights', bg: 'bg-stone-700', text: 'text-white' },
};

export const DEFAULT_META = { name: 'Currency', bg: 'bg-stone-400', text: 'text-white' };

/**
 * Fetches latest daily BNM MYR middle rates via our server Route Handler
 * (full 27 currencies from BNM Open API with automatic data.gov.my fallback).
 * All returned values are normalized to MYR per 1 unit of foreign currency.
 */
export async function fetchDailyBnmRates(): Promise<DailyFxSnapshot> {
  const response = await fetch('/api/dashboard/fx-daily');

  if (!response.ok) throw new Error('API Sync Failed');

  const data = (await response.json()) as DailyFxSnapshot;

  if (!data || !data.rates || Object.keys(data.rates).length === 0) {
    throw new Error('No data available');
  }

  return {
    rates: data.rates,
    lastUpdated: data.lastUpdated,
    retrievedAt: data.retrievedAt || new Date().toISOString(),
  };
}

export default function ForexBoard({
  thirdCurrency: controlledThirdCurrency,
  onThirdCurrencyChange,
  selectedCurrency,
  onSelectCurrency,
  onSnapshotLoaded,
  embedded = false,
}: ForexBoardProps = {}) {
  const [rates, setRates] = useState<Record<string, number>>({});
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [internalThird, setInternalThird] = useState('EUR');
  const [isSearching, setIsSearching] = useState(false);

  const thirdCurrency = controlledThirdCurrency ?? internalThird;
  const setThirdCurrency = (code: string) => {
    if (onThirdCurrencyChange) {
      onThirdCurrencyChange(code);
    } else {
      setInternalThird(code);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const snapshot = await fetchDailyBnmRates();
        if (cancelled) return;
        setRates(snapshot.rates);
        setLastUpdated(snapshot.lastUpdated);
        setError(null);
        onSnapshotLoaded?.(snapshot);
      } catch (err) {
        console.error('Forex Fetch Error:', err);
        if (!cancelled) {
          setError('Rate Sync Unavailable');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const availableCurrencies = useMemo(() => {
    return Object.keys(rates)
      .filter((c) => c !== 'USD' && c !== 'SGD')
      .sort();
  }, [rates]);

  const formatRate = (rate: number | undefined, unitMultiplier: number): string => {
    if (rate === undefined) return '—.——';
    const scaled = rate * unitMultiplier;
    return scaled.toFixed(4);
  };

  const renderCurrencyRow = (code: string, isEditable = false) => {
    const meta = CURRENCY_META[code] || { ...DEFAULT_META, name: code };
    const rate = rates[code];
    const displayUnit = getCurrencyDisplayUnit(code);
    const formattedRate = formatRate(rate, displayUnit);
    const isActive = selectedCurrency === code;

    return (
      <div
        onClick={onSelectCurrency ? () => onSelectCurrency(code) : undefined}
        role={onSelectCurrency ? 'button' : undefined}
        tabIndex={onSelectCurrency ? 0 : undefined}
        onKeyDown={
          onSelectCurrency
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCurrency(code);
                }
              }
            : undefined
        }
        aria-label={onSelectCurrency ? `Graph MYR per ${code}` : undefined}
        className={`group relative flex flex-col mb-4 last:mb-0 rounded-xl px-2.5 py-2 -mx-2.5 transition-colors ${
          onSelectCurrency ? 'cursor-pointer hover:bg-stone-50' : ''
        } ${isActive ? 'bg-stone-100/90 ring-1 ring-stone-300' : ''}`}
      >
        <div className="flex items-center gap-2.5 mb-1.5">
          <div
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest uppercase shadow-xs ${meta.bg} ${meta.text}`}
          >
            {code}
          </div>
          <span className="text-[11px] font-sans font-semibold text-stone-700 uppercase tracking-wider truncate">
            {meta.name}
          </span>

          {isEditable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsSearching(!isSearching);
              }}
              aria-label={`Change third currency (currently ${code})`}
              aria-expanded={isSearching}
              className="ml-auto p-1.5 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-200/70 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex justify-between items-baseline border-b border-stone-100 pb-2">
          <span className="font-sans font-semibold text-stone-400 text-[11px] tracking-wider uppercase">
            MYR per {displayUnit.toLocaleString('en-MY')} {code}
          </span>
          <span className="font-sans font-medium text-3xl text-stone-900 tracking-tight tabular-nums">
            {formattedRate}
          </span>
        </div>
      </div>
    );
  };

  const cardClass = embedded
    ? 'card w-full h-full bg-white border border-stone-200 rounded-2xl overflow-visible'
    : 'card w-full md:w-[380px] bg-white shadow-xl border border-black rounded-[2.5rem] overflow-visible';

  return (
    <div className={embedded ? 'w-full h-full' : 'flex justify-center w-full p-4 bg-transparent'}>
      <div className={cardClass}>
        <div className="card-body p-5 sm:p-6 relative flex flex-col justify-between">
          <div>
          <div className="mb-5">
            <h3 className="text-xl font-sans font-semibold text-stone-900 tracking-tight">
              Daily Mid-Rate
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              {loading
                ? 'Fetching daily feed…'
                : error
                  ? 'Feed unavailable'
                  : `BNM Observation: ${lastUpdated}`}
            </p>
          </div>

          {loading ? (
            <div className="space-y-6 animate-pulse py-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="h-4 w-24 bg-stone-100 rounded" />
                  <div className="h-9 w-full bg-stone-100 rounded-lg" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="py-10 text-center">
              <span className="text-stone-500 text-sm">{error}</span>
            </div>
          ) : (
            <div className="flex flex-col">
              {renderCurrencyRow('USD')}
              {renderCurrencyRow('SGD')}

              <div className="relative">
                {renderCurrencyRow(thirdCurrency, true)}

                {isSearching && (
                  <div className="absolute top-12 left-0 right-0 bg-white border border-stone-200 shadow-xl rounded-2xl z-40 p-2">
                    <div className="max-h-56 overflow-y-auto space-y-1">
                      {availableCurrencies.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setThirdCurrency(code);
                            onSelectCurrency?.(code);
                            setIsSearching(false);
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-between ${
                            thirdCurrency === code
                              ? 'bg-stone-900 text-white'
                              : 'text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span className="font-semibold">{code}</span>
                          <span className="text-[11px] opacity-70">
                            {CURRENCY_META[code]?.name || ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
