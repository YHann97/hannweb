export type Frequency = 'monthly' | 'weekly' | 'daily';

export type Observation = {
  seriesId: string;
  period: string; // YYYY-MM for monthly; YYYY-MM-DD for effective/daily dates
  value: number | null;
  unit: string;
  frequency: Frequency;
  region?: string;
  scheme?: string;
};

export type DatasetStatus = 'ok' | 'stale' | 'unavailable';
export type MarketReadSource = 'direct' | 'neon';

export type DatasetResult = {
  datasetId: string;
  title: string;
  observations: Observation[];
  sourceUrl: string;
  sourceLabel: string;
  licence: string;
  licenceUrl: string;
  sourceUpdatedAt: string | null;
  retrievedAt: string | null;
  lastSuccessfulFetchAt: string | null;
  status: DatasetStatus;
  requestedSource?: MarketReadSource;
  actualSource?: MarketReadSource;
  fallbackReason?: string | null;
  errorMessage?: string;
};

export type FuelPriceGapRow = {
  id: string;
  label: string;
  fuel: string;
  region: string;
  scheme: string;
  period: string | null;
  referenceSeriesId: string;
  eligibleSeriesId: string;
  referencePrice: number | null;
  eligiblePrice: number | null;
  gapPerLitre: number | null;
  unit: string;
  status: 'available' | 'unavailable';
};

export type DashboardMarketPayload = {
  brent: DatasetResult;
  fuel: DatasetResult;
  monthlyFx: DatasetResult;
  cpiTransport: DatasetResult;
  ipiCrudeOil: DatasetResult;
  generatedAt: string;
};
