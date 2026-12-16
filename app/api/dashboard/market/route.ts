import { NextResponse } from 'next/server';
import { loadDashboardMarketPayload } from '@/app/lib/market/fetchers';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const bypassCache = searchParams.get('refresh') === '1';

  const payload = await loadDashboardMarketPayload({ bypassCache });
  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': bypassCache ? 'no-store' : 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
