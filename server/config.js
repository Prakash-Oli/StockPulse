import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ quiet: true });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_FILE = path.resolve(__dirname, '../data/workspace.json');

export const BASE_QUOTE_URL = 'https://api.stockdata.org/v1/data/quote';
export const BASE_INTRADAY_URL = 'https://api.stockdata.org/v1/data/intraday';

/**
 * Determine whether the provided API key should activate Demo Mode.
 * @param {string | undefined} apiKey
 * @returns {boolean}
 */
export function isDemoApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') return true;
  const trimmed = apiKey.trim();
  return trimmed === '' || trimmed === 'demo-key-here' || trimmed.length < 10;
}

/**
 * Build runtime configuration with optional overrides (useful in tests).
 * @param {Record<string, unknown>} [overrides]
 */
export function getConfig(overrides = {}) {
  const port = Number(overrides.port ?? process.env.PORT ?? 3000);
  const apiKey = String(overrides.apiKey ?? process.env.STOCKDATA_API_KEY ?? 'demo-key-here').trim();
  const cacheTtlMs = Number(overrides.cacheTtlMs ?? process.env.CACHE_TTL_MS ?? 300_000);
  const nodeEnv = String(overrides.nodeEnv ?? process.env.NODE_ENV ?? 'development');
  const dataFile = String(overrides.dataFile ?? process.env.STOCKPULSE_DATA_FILE ?? DEFAULT_DATA_FILE);

  return {
    port: Number.isFinite(port) && port > 0 ? port : 3000,
    apiKey,
    isDemoMode: isDemoApiKey(apiKey),
    cacheTtlMs: Number.isFinite(cacheTtlMs) && cacheTtlMs >= 0 ? cacheTtlMs : 300_000,
    nodeEnv,
    dataFile
  };
}

export const config = getConfig();
