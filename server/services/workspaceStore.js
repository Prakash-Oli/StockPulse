import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '../middleware/errorHandler.js';
import { normalizeTickers } from './stockService.js';

const DEFAULT_WORKSPACE = () => ({
  holdings: [],
  alerts: []
});

/**
 * Persistent JSON store for user portfolio holdings and price alerts.
 * Gracefully falls back to in-memory persistence in read-only environments.
 */
export function createWorkspaceStore({ dataFile } = {}) {
  let memoryFallback = null;
  let writeQueue = Promise.resolve();

  async function readState() {
    if (memoryFallback) {
      return structuredClone(memoryFallback);
    }

    if (!dataFile) {
      memoryFallback = DEFAULT_WORKSPACE();
      return structuredClone(memoryFallback);
    }

    try {
      const raw = await fs.readFile(dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        holdings: Array.isArray(parsed.holdings) ? parsed.holdings : [],
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : []
      };
    } catch (err) {
      if (err.code === 'ENOENT') {
        return DEFAULT_WORKSPACE();
      }
      throw err;
    }
  }

  async function writeState(state) {
    if (memoryFallback || !dataFile) {
      memoryFallback = structuredClone(state);
      return;
    }

    try {
      const dir = path.dirname(dataFile);
      await fs.mkdir(dir, { recursive: true });
      const tempFile = `${dataFile}.${process.pid}.tmp`;
      await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
      await fs.rename(tempFile, dataFile);
    } catch (err) {
      if (err.code === 'EROFS' || err.code === 'EACCES' || err.code === 'EPERM') {
        memoryFallback = structuredClone(state);
        return;
      }
      throw err;
    }
  }

  function enqueue(task) {
    const next = writeQueue.then(task);
    writeQueue = next.catch(() => {});
    return next;
  }

  async function getHoldings() {
    const state = await readState();
    return state.holdings;
  }

  function upsertHolding({ ticker, shares, avgCost }) {
    const [symbol] = normalizeTickers(ticker);
    if (!symbol) {
      throw new ApiError(400, 'Please provide a valid stock ticker symbol.', 'INVALID_TICKER');
    }

    const parsedShares = Number(shares);
    const parsedAvgCost = Number(avgCost);

    if (!Number.isFinite(parsedShares) || parsedShares <= 0) {
      throw new ApiError(400, 'Shares must be a positive number.', 'INVALID_SHARES');
    }
    if (!Number.isFinite(parsedAvgCost) || parsedAvgCost <= 0) {
      throw new ApiError(400, 'Average cost must be a positive number.', 'INVALID_COST');
    }

    return enqueue(async () => {
      const state = await readState();
      const now = new Date().toISOString();
      const existingIndex = state.holdings.findIndex((h) => h.ticker === symbol);

      const record = {
        ticker: symbol,
        shares: Number(parsedShares.toFixed(4)),
        avgCost: Number(parsedAvgCost.toFixed(2)),
        updatedAt: now
      };

      if (existingIndex >= 0) {
        state.holdings[existingIndex] = record;
      } else {
        state.holdings.push(record);
      }

      await writeState(state);
      return record;
    });
  }

  function removeHolding(rawTicker) {
    const [symbol] = normalizeTickers(rawTicker);
    if (!symbol) {
      throw new ApiError(400, 'Invalid ticker symbol.', 'INVALID_TICKER');
    }

    return enqueue(async () => {
      const state = await readState();
      const before = state.holdings.length;
      state.holdings = state.holdings.filter((h) => h.ticker !== symbol);

      if (state.holdings.length === before) {
        throw new ApiError(404, `No portfolio holding found for ${symbol}.`, 'HOLDING_NOT_FOUND');
      }

      await writeState(state);
      return { removed: symbol };
    });
  }

  async function getAlerts() {
    const state = await readState();
    return state.alerts;
  }

  function createAlert({ ticker, condition, targetPrice }) {
    const [symbol] = normalizeTickers(ticker);
    if (!symbol) {
      throw new ApiError(400, 'Please provide a valid stock ticker symbol.', 'INVALID_TICKER');
    }

    if (condition !== 'above' && condition !== 'below') {
      throw new ApiError(400, 'Condition must be "above" or "below".', 'INVALID_CONDITION');
    }

    const parsedTarget = Number(targetPrice);
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      throw new ApiError(400, 'Target price must be a positive number.', 'INVALID_TARGET_PRICE');
    }

    return enqueue(async () => {
      const state = await readState();
      const alert = {
        id: crypto.randomUUID(),
        ticker: symbol,
        condition,
        targetPrice: Number(parsedTarget.toFixed(2)),
        triggered: false,
        triggeredAt: null,
        triggeredPrice: null,
        createdAt: new Date().toISOString()
      };

      state.alerts.unshift(alert);
      await writeState(state);
      return alert;
    });
  }

  function deleteAlert(alertId) {
    if (!alertId || typeof alertId !== 'string') {
      throw new ApiError(400, 'Alert ID is required.', 'INVALID_ALERT_ID');
    }

    return enqueue(async () => {
      const state = await readState();
      const before = state.alerts.length;
      state.alerts = state.alerts.filter((a) => a.id !== alertId);

      if (state.alerts.length === before) {
        throw new ApiError(404, 'Price alert not found.', 'ALERT_NOT_FOUND');
      }

      await writeState(state);
      return { deleted: alertId };
    });
  }

  function markAlertsTriggered(triggeredMatches) {
    if (!Array.isArray(triggeredMatches) || triggeredMatches.length === 0) {
      return Promise.resolve([]);
    }

    const matchMap = new Map(triggeredMatches.map((m) => [m.id, m]));
    return enqueue(async () => {
      const state = await readState();
      const now = new Date().toISOString();
      const updated = [];

      state.alerts = state.alerts.map((alert) => {
        const match = matchMap.get(alert.id);
        if (match && !alert.triggered) {
          const nextAlert = {
            ...alert,
            triggered: true,
            triggeredAt: now,
            triggeredPrice: match.price
          };
          updated.push(nextAlert);
          return nextAlert;
        }
        return alert;
      });

      if (updated.length > 0) {
        await writeState(state);
      }
      return updated;
    });
  }

  return {
    getHoldings,
    upsertHolding,
    removeHolding,
    getAlerts,
    createAlert,
    deleteAlert,
    markAlertsTriggered
  };
}
