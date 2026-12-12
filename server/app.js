import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/api.js';
import { TTLCache } from './services/cache.js';
import { createStockService } from './services/stockService.js';
import { createWorkspaceStore } from './services/workspaceStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

/**
 * Create and configure the Express application without binding a network port.
 * Exported separately so tests and serverless adapters can mount it directly.
 * @param {Record<string, unknown>} [overrides]
 */
export function createApp(overrides = {}) {
  const cfg = getConfig(overrides);
  const cache = overrides.cache || new TTLCache(cfg.cacheTtlMs);
  const stockService =
    overrides.stockService ||
    createStockService({
      apiKey: cfg.apiKey,
      cache,
      fetchFn: overrides.fetchFn
    });
  const workspaceStore =
    overrides.workspaceStore ||
    createWorkspaceStore({
      dataFile: cfg.dataFile
    });

  const app = express();
  app.disable('x-powered-by');

  // Lightweight security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json());

  // Mount REST API
  app.use('/api', createApiRouter(stockService, workspaceStore));

  // Serve static frontend assets
  app.use(
    express.static(PUBLIC_DIR, {
      extensions: ['html'],
      maxAge: cfg.nodeEnv === 'production' ? '1h' : 0
    })
  );

  // SPA fallback for browser navigation
  app.get('*', (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  app.use(errorHandler);

  return { app, config: cfg, stockService, workspaceStore };
}
