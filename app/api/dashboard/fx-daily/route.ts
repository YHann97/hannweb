import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

interface BnmRateItem {
  currency_code?: string;
  unit?: number;
  rate?: {
    date?: string;
    buying_rate?: number | null;
    selling_rate?: number | null;
    middle_rate?: number | null;
  };
}

interface DataGovRateRecord {
  date: string;
  rate_type: 'buying' | 'selling';
  [currencyCode: string]: string | number;
}

async function fetchFromBnmOpenApi() {
  const res = await fetch('https://api.bnm.gov.my/public/exchange-rate', {
    headers: {
      Accept: 'application/vnd.BNM.API.v1+json',
      'User-Agent': 'hannweb-dashboard/1.0',
    },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`BNM API HTTP ${res.status}`);
  }

  const json = (await res.json()) as { data?: BnmRateItem[] };
  if (!Array.isArray(json.data) || json.data.length === 0) {
    throw new Error('BNM API returned empty data');
  }

  const rates: Record<string, number> = {};
  let latestDate = '';

  for (const item of json.data) {
    const code = item.currency_code?.trim().toUpperCase();
    const unit = typeof item.unit === 'number' && item.unit > 0 ? item.unit : 1;
    const rateObj = item.rate;
    if (!code || !/^[A-Z]{3}$/.test(code) || !rateObj) continue;

    if (rateObj.date && rateObj.date > latestDate) {
      latestDate = rateObj.date;
    }

    const mid =
      typeof rateObj.middle_rate === 'number' && Number.isFinite(rateObj.middle_rate)
        ? rateObj.middle_rate
        : typeof rateObj.buying_rate === 'number' &&
            typeof rateObj.selling_rate === 'number' &&
            Number.isFinite(rateObj.buying_rate) &&
            Number.isFinite(rateObj.selling_rate)
          ? (rateObj.buying_rate + rateObj.selling_rate) / 2
          : null;

    if (mid !== null && mid > 0) {
      // Normalize to MYR per 1 unit of foreign currency
      rates[code] = mid / unit;
    }
  }

  if (Object.keys(rates).length === 0) {
    throw new Error('BNM API yielded zero valid currency rates');
  }

  return {
    rates,
    lastUpdated: latestDate || new Date().toISOString().slice(0, 10),
    retrievedAt: new Date().toISOString(),
    source: 'bnm_open_api',
  };
}

async function fetchFromDataGovFallback() {
  const res = await fetch(
    'https://api.data.gov.my/data-catalogue?id=exchangerates_daily_1130&limit=10&sort=-date',
    {
      headers: { 'User-Agent': 'hannweb-dashboard/1.0' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) {
    throw new Error(`data.gov.my fallback HTTP ${res.status}`);
  }

  const records = (await res.json()) as DataGovRateRecord[];
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error('data.gov.my fallback returned empty data');
  }

  const latestDate = String(records[0].date);
  const latestRecords = records.filter((r) => String(r.date) === latestDate);
  const sample = latestRecords[0];
  const buyRow = latestRecords.find((r) => r.rate_type === 'buying');
  const sellRow = latestRecords.find((r) => r.rate_type === 'selling');

  const rates: Record<string, number> = {};
  for (const key of Object.keys(sample)) {
    if (!/^[a-z]{3}$/.test(key) || key === 'date' || key === 'rate_type') continue;
    const buyVal = buyRow && buyRow[key] !== undefined ? Number(buyRow[key]) : null;
    const sellVal = sellRow && sellRow[key] !== undefined ? Number(sellRow[key]) : null;
    const validBuy = buyVal !== null && Number.isFinite(buyVal) ? buyVal : null;
    const validSell = sellVal !== null && Number.isFinite(sellVal) ? sellVal : null;
    if (validBuy !== null && validSell !== null) {
      rates[key.toUpperCase()] = (validBuy + validSell) / 2;
    } else if (validSell !== null) {
      rates[key.toUpperCase()] = validSell;
    } else if (validBuy !== null) {
      rates[key.toUpperCase()] = validBuy;
    }
  }

  return {
    rates,
    lastUpdated: latestDate,
    retrievedAt: new Date().toISOString(),
    source: 'data_gov_my_daily_1130',
  };
}

export async function GET() {
  try {
    const payload = await fetchFromBnmOpenApi();
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (bnmErr) {
    console.warn('BNM Open API failed, falling back to data.gov.my:', bnmErr);
    try {
      const fallback = await fetchFromDataGovFallback();
      return NextResponse.json(fallback, {
        headers: {
          'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400',
        },
      });
    } catch (fallbackErr) {
      console.error('Daily FX fallback failed:', fallbackErr);
      return NextResponse.json({ error: 'Daily FX feed unavailable' }, { status: 502 });
    }
  }
}
