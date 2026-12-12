import { Router } from 'express';
import { apiNotFoundHandler } from '../middleware/errorHandler.js';

/**
 * Wrap async route handlers so rejected promises flow to Express error middleware.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Build REST API router backed by the given StockService instance.
 * @param {ReturnType<import('../services/stockService.js').createStockService>} stockService
 */
export function createApiRouter(stockService) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'stockpulse',
      mode: stockService.isDemoMode ? 'demo' : 'live',
      uptimeSeconds: Math.floor(process.uptime()),
      cache: stockService.getCacheStats(),
      timestamp: new Date().toISOString()
    });
  });

  router.get('/sectors', (_req, res) => {
    res.json({
      sectors: stockService.getSectors()
    });
  });

  router.get(
    '/stocks/search',
    asyncHandler(async (req, res) => {
      const q = String(req.query.q || '');
      const result = await stockService.searchStocks(q);
      res.json(result);
    })
  );

  router.get(
    '/stocks',
    asyncHandler(async (req, res) => {
      const category = String(req.query.category || 'popular');
      const symbols = String(req.query.symbols || '');
      const useCache = req.query.refresh !== 'true';
      const result = await stockService.getQuotes({ category, symbols, useCache });
      res.json(result);
    })
  );

  router.get(
    '/stocks/:ticker/intraday',
    asyncHandler(async (req, res) => {
      const range = String(req.query.range || '1D').toUpperCase();
      const result = await stockService.getIntraday(req.params.ticker, range);
      res.json(result);
    })
  );

  router.post('/cache/clear', (_req, res) => {
    const result = stockService.clearCache();
    res.json(result);
  });

  router.use(apiNotFoundHandler);

  return router;
}
