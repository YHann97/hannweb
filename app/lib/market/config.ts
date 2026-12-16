export const MARKET_SOURCES = {
  worldBankLandingUrl: 'https://www.worldbank.org/en/research/commodity-markets',
  worldBankMonthlyXlsxDefaultUrl:
    'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx',
  fuelPriceCsvUrl: 'https://storage.data.gov.my/commodities/fuelprice.csv',
  monthlyFxCsvUrl: 'https://storage.data.gov.my/finsector/exr/monthly.csv',
  cpi2dCsvUrl: 'https://storage.dosm.gov.my/cpi/cpi_2d.csv',
  mcoicopCsvUrl: 'https://storage.dosm.gov.my/dictionaries/mcoicop.csv',
  ipi3dCsvUrl: 'https://storage.dosm.gov.my/ipi/ipi_3d.csv',
} as const;

export const MARKET_LICENCES = {
  ccBy40: {
    label: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
} as const;

export const DEFAULT_REVALIDATE_SECONDS = 86400; // Daily refresh check
export const FETCH_TIMEOUT_MS = 20000;
export const MAX_FETCH_RETRIES = 2;

export function getMarketRevalidateSeconds(): number {
  const raw = process.env.MARKET_REVALIDATE_SECONDS;
  if (!raw) return DEFAULT_REVALIDATE_SECONDS;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 60) {
    return DEFAULT_REVALIDATE_SECONDS;
  }
  return parsed;
}

export function getWorldBankMonthlyXlsxUrl(): string {
  const configured = process.env.WORLD_BANK_MONTHLY_XLSX_URL?.trim();
  if (configured && /^https:\/\//i.test(configured)) {
    return configured;
  }
  return MARKET_SOURCES.worldBankMonthlyXlsxDefaultUrl;
}

export const FUEL_SERIES_META: Record<
  string,
  { label: string; fuel: string; region: string; scheme: string }
> = {
  ron95: {
    label: 'RON95 (Reference)',
    fuel: 'RON95',
    region: 'Malaysia',
    scheme: 'Published retail reference',
  },
  ron95_budi95: {
    label: 'RON95 (BUDI95)',
    fuel: 'RON95',
    region: 'Malaysia',
    scheme: 'BUDI95 eligible',
  },
  ron95_skps: {
    label: 'RON95 (SKPS)',
    fuel: 'RON95',
    region: 'Malaysia',
    scheme: 'SKPS eligible',
  },
  ron97: {
    label: 'RON97',
    fuel: 'RON97',
    region: 'Malaysia',
    scheme: 'Market float',
  },
  diesel: {
    label: 'Diesel (Peninsular)',
    fuel: 'Diesel',
    region: 'Peninsular Malaysia',
    scheme: 'Published retail reference',
  },
  diesel_eastmsia: {
    label: 'Diesel (Sabah, Sarawak & Labuan)',
    fuel: 'Diesel',
    region: 'Sabah, Sarawak & Labuan',
    scheme: 'East Malaysia retail',
  },
  diesel_skds: {
    label: 'Diesel (SKDS)',
    fuel: 'Diesel',
    region: 'Peninsular Malaysia',
    scheme: 'SKDS eligible',
  },
  diesel_budi: {
    label: 'Diesel (BUDI)',
    fuel: 'Diesel',
    region: 'Peninsular Malaysia',
    scheme: 'BUDI eligible',
  },
};

export const VERIFIED_MONTHLY_FX_CURRENCIES = ['USD', 'SGD', 'EUR'] as const;
