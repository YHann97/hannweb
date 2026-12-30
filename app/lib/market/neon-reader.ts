import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import type { Frequency, MarketReadSource, Observation } from './types';

function readEnvLocalKey(key: string): string | null {
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (!fs.existsSync(envPath)) return null;
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const idx = line.indexOf('=');
      if (line.slice(0, idx).trim() === key) {
        const val = line
          .slice(idx + 1)
          .trim()
          .replace(/^['"]|['"]$/g, '');
        return val || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getRequestedMarketReadSource(): MarketReadSource {
  const mode = (process.env.MARKET_READ_SOURCE || readEnvLocalKey('MARKET_READ_SOURCE') || 'direct')
    .trim()
    .toLowerCase();
  return mode === 'neon' ? 'neon' : 'direct';
}

export function shouldReadMarketFromNeon(): boolean {
  return getRequestedMarketReadSource() === 'neon';
}

export function resolveNeonDatabaseUrl(): string | null {
  // Prefer least-privilege read-only credential if configured, otherwise DATABASE_URL
  const url = (
    process.env.DATABASE_READ_URL ||
    process.env.DATABASE_URL ||
    readEnvLocalKey('DATABASE_READ_URL') ||
    readEnvLocalKey('DATABASE_URL') ||
    ''
  ).trim();
  if (!url || !/^postgres(ql)?:\/\//i.test(url)) {
    return null;
  }
  return url;
}

export function sanitizeFallbackReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Strip any embedded connection strings or credentials before surfacing
  const scrubbed = raw.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[redacted-dsn]');
  return scrubbed.slice(0, 180) || 'Neon read unavailable';
}

export async function readDatasetFromNeon(datasetId: string): Promise<{
  observations: Observation[];
  sourceUpdatedAt: string | null;
  lastSuccessfulFetchAt: string | null;
}> {
  const databaseUrl = resolveNeonDatabaseUrl();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured for Neon read path');
  }

  const sql = neon(databaseUrl);

  const [metaRows, obsRows] = await Promise.all([
    sql`
      SELECT source_updated_at, last_successful_fetch_at
      FROM datasets
      WHERE dataset_id = ${datasetId}
      LIMIT 1
    `,
    sql`
      SELECT series_id, period, value, unit, frequency, region, scheme
      FROM observations
      WHERE dataset_id = ${datasetId}
      ORDER BY period ASC, series_id ASC
    `,
  ]);

  if (!Array.isArray(obsRows) || obsRows.length === 0) {
    throw new Error(`Neon returned zero observations for dataset '${datasetId}'`);
  }

  const observations: Observation[] = obsRows.map((row) => ({
    seriesId: String(row.series_id),
    period: String(row.period),
    value: row.value === null || row.value === undefined ? null : Number(row.value),
    unit: String(row.unit),
    frequency: String(row.frequency) as Frequency,
    region: row.region ? String(row.region) : undefined,
    scheme: row.scheme ? String(row.scheme) : undefined,
  }));

  const meta = metaRows[0];
  const sourceUpdatedAt = meta?.source_updated_at ? String(meta.source_updated_at) : null;
  const lastSuccessfulFetchAt = meta?.last_successful_fetch_at
    ? new Date(String(meta.last_successful_fetch_at)).toISOString()
    : null;

  return {
    observations,
    sourceUpdatedAt,
    lastSuccessfulFetchAt,
  };
}
