'use client';

import React, { useCallback, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import NGBusSchedule, { type BusStop } from '../BusSchedule/NGBusSchedule';
import DashboardDock, { type DashboardSectionId } from './DashboardDock';
import OilFuelSection from './OilFuelSection';
import ExchangeRatesSection from './ExchangeRatesSection';
import DataMethodologyNote from './DataMethodologyNote';
import type { DashboardMarketPayload } from '@/app/lib/market/types';

function parseSection(param: string | null): DashboardSectionId {
  if (param === 'oil' || param === 'fx' || param === 'transport') {
    return param;
  }
  return 'transport';
}

const SECTION_META: Record<DashboardSectionId, { title: string }> = {
  transport: {
    title: 'Transport',
  },
  oil: {
    title: 'Oil & fuel',
  },
  fx: {
    title: 'Exchange rates',
  },
};

export default function DashboardShell({
  initialMarketPayload,
}: {
  initialMarketPayload: DashboardMarketPayload;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeSection = parseSection(searchParams.get('section'));

  // Shared state preserved across section navigation
  const [selectedStop, setSelectedStop] = useState<BusStop | null>(null);
  const [thirdCurrency, setThirdCurrency] = useState<string>('EUR');
  const [marketPayload, setMarketPayload] = useState<DashboardMarketPayload>(initialMarketPayload);
  const [isRefreshingMarket, setIsRefreshingMarket] = useState<boolean>(false);

  const handleSelectSection = useCallback(
    (nextSection: DashboardSectionId) => {
      if (nextSection === activeSection) return;
      const params = new URLSearchParams(searchParams.toString());
      if (nextSection === 'transport') {
        params.delete('section');
      } else {
        params.set('section', nextSection);
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [activeSection, pathname, router, searchParams]
  );

  const handleRetryRefresh = useCallback(async () => {
    try {
      setIsRefreshingMarket(true);
      const res = await fetch('/api/dashboard/market?refresh=1', { cache: 'no-store' });
      if (!res.ok) return;
      const fresh: DashboardMarketPayload = await res.json();
      setMarketPayload(fresh);
    } catch (err) {
      console.error('Market refresh failed:', err);
    } finally {
      setIsRefreshingMarket(false);
    }
  }, []);

  const meta = SECTION_META[activeSection];

  return (
    <div className="relative bg-stone-50/50 min-h-[calc(100vh-140px)]">
      {/* Floating secondary dashboard dock (does not replace or shift site NavBar) */}
      <DashboardDock activeSection={activeSection} onSelectSection={handleSelectSection} />

      {/* Dashboard-only left gutter on desktop, bottom clearance on mobile */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:pl-32 lg:pr-8 pt-6 pb-28 lg:pb-14">
        <header className="mb-6">
          <h1 className="text-3xl font-serif tracking-tight text-stone-900">
            {meta.title}
          </h1>
        </header>

        {/* Transport panel — kept mounted with hidden toggle to retain stop DB & selectedStop without re-fetching, while polling pauses when inactive */}
        <div
          id="dashboard-panel-transport"
          role="tabpanel"
          aria-labelledby="dashboard-tab-transport"
          hidden={activeSection !== 'transport'}
        >
          <NGBusSchedule
            selectedStop={selectedStop}
            onSelectStop={setSelectedStop}
            isActive={activeSection === 'transport'}
          />
        </div>

        {/* Oil & fuel panel */}
        {activeSection === 'oil' && (
          <div
            id="dashboard-panel-oil"
            role="tabpanel"
            aria-labelledby="dashboard-tab-oil"
          >
            <OilFuelSection
              payload={marketPayload}
              onRetryRefresh={handleRetryRefresh}
              isRefreshing={isRefreshingMarket}
            />
          </div>
        )}

        {/* Exchange rates panel */}
        {activeSection === 'fx' && (
          <div
            id="dashboard-panel-fx"
            role="tabpanel"
            aria-labelledby="dashboard-tab-fx"
          >
            <ExchangeRatesSection
              payload={marketPayload}
              thirdCurrency={thirdCurrency}
              onThirdCurrencyChange={setThirdCurrency}
              onRetryRefresh={handleRetryRefresh}
              isRefreshing={isRefreshingMarket}
            />
          </div>
        )}

        {activeSection !== 'transport' && <DataMethodologyNote payload={marketPayload} />}
      </div>
    </div>
  );
}
