import React, { Suspense } from 'react';
import NavBar from '../components/Navbar/NavBar';
import Footer from '../components/Footer/Footer';
import DashboardShell from '../components/Dashboard/DashboardShell';
import { loadDashboardMarketPayload } from '../lib/market/fetchers';

export const revalidate = 86400;

export default async function DashboardPage() {
  const initialMarketPayload = await loadDashboardMarketPayload();

  return (
    <main>
      <NavBar />
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-stone-500">
            Loading dashboard…
          </div>
        }
      >
        <DashboardShell initialMarketPayload={initialMarketPayload} />
      </Suspense>
      <Footer />
    </main>
  );
}
