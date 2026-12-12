import { Router } from 'express';
import { apiNotFoundHandler } from '../middleware/errorHandler.js';
import { evaluatePriceAlerts, getPortfolioReport } from '../services/portfolioService.js';

/**
 * Wrap async route handlers so rejected promises flow to Express error middleware.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Build REST API router backed by StockService and WorkspaceStore.
 * @param {ReturnType<import('../services/stockService.js').createStockService>} stockService
 * @param {ReturnType<import('../services/workspaceStore.js').createWorkspaceStore>} workspaceStore
 */
export function createApiRouter(stockService, workspaceStore) {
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

  // Portfolio Tracker endpoints
  router.get(
    '/portfolio',
    asyncHandler(async (_req, res) => {
      const report = await getPortfolioReport(workspaceStore, stockService);
      res.json(report);
    })
  );

  router.post(
    '/portfolio',
    asyncHandler(async (req, res) => {
      const { ticker, shares, avgCost } = req.body || {};
      const holding = await workspaceStore.upsertHolding({ ticker, shares, avgCost });
      const report = await getPortfolioReport(workspaceStore, stockService);
      res.status(201).json({ holding, ...report });
    })
  );

  router.delete(
    '/portfolio/:ticker',
    asyncHandler(async (req, res) => {
      const removed = await workspaceStore.removeHolding(req.params.ticker);
      const report = await getPortfolioReport(workspaceStore, stockService);
      res.json({ ...removed, ...report });
    })
  );

  // Price Alerts endpoints
  router.get(
    '/alerts',
    asyncHandler(async (_req, res) => {
      const result = await evaluatePriceAlerts(workspaceStore, stockService);
      res.json(result);
    })
  );

  router.post(
    '/alerts',
    asyncHandler(async (req, res) => {
      const { ticker, condition, targetPrice } = req.body || {};
      const alert = await workspaceStore.createAlert({ ticker, condition, targetPrice });
      const result = await evaluatePriceAlerts(workspaceStore, stockService);
      res.status(201).json({ alert, ...result });
    })
  );

  router.post(
    '/alerts/evaluate',
    asyncHandler(async (_req, res) => {
      const result = await evaluatePriceAlerts(workspaceStore, stockService);
      res.json(result);
    })
  );

  router.delete(
    '/alerts/:id',
    asyncHandler(async (req, res) => {
      const removed = await workspaceStore.deleteAlert(req.params.id);
      const result = await evaluatePriceAlerts(workspaceStore, stockService);
      res.json({ ...removed, ...result });
    })
  );

  router.use(apiNotFoundHandler);

  return router;
}
