/**
 * Portfolio valuation and price-alert evaluation domain services.
 */

export function buildEmptyPortfolioSummary() {
  return {
    positionsCount: 0,
    totalValue: 0,
    totalCost: 0,
    totalPnL: 0,
    totalPnLPercent: 0,
    totalDayPnL: 0
  };
}

/**
 * Compute portfolio positions, allocations, and aggregate P&L metrics.
 * @param {ReturnType<import('./workspaceStore.js').createWorkspaceStore>} workspaceStore
 * @param {ReturnType<import('./stockService.js').createStockService>} stockService
 */
export async function getPortfolioReport(workspaceStore, stockService) {
  const holdings = await workspaceStore.getHoldings();
  if (holdings.length === 0) {
    return {
      positions: [],
      summary: buildEmptyPortfolioSummary()
    };
  }

  const tickers = holdings.map((h) => h.ticker);
  const { stocks, meta } = await stockService.getQuotes({ symbols: tickers.join(',') });
  const quoteMap = new Map(stocks.map((q) => [q.ticker, q]));

  let totalValue = 0;
  let totalCost = 0;
  let totalDayPnL = 0;

  const rawPositions = holdings.map((holding) => {
    const quote = quoteMap.get(holding.ticker);
    const currentPrice = quote ? quote.price : holding.avgCost;
    const dayChange = quote ? quote.day_change : 0;

    const marketValue = holding.shares * currentPrice;
    const costBasis = holding.shares * holding.avgCost;
    const unrealizedPnL = marketValue - costBasis;
    const unrealizedPnLPercent = costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0;
    const dayPnL = holding.shares * dayChange;

    totalValue += marketValue;
    totalCost += costBasis;
    totalDayPnL += dayPnL;

    return {
      ticker: holding.ticker,
      name: quote?.name || holding.ticker,
      sector: quote?.sector || 'Market',
      shares: holding.shares,
      avgCost: holding.avgCost,
      currentPrice: Number(currentPrice.toFixed(2)),
      changePercent: quote?.change_percent ?? 0,
      marketValue: Number(marketValue.toFixed(2)),
      costBasis: Number(costBasis.toFixed(2)),
      unrealizedPnL: Number(unrealizedPnL.toFixed(2)),
      unrealizedPnLPercent: Number(unrealizedPnLPercent.toFixed(2)),
      dayPnL: Number(dayPnL.toFixed(2)),
      updatedAt: holding.updatedAt
    };
  });

  const positions = rawPositions
    .map((pos) => ({
      ...pos,
      allocationPercent: totalValue > 0 ? Number(((pos.marketValue / totalValue) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => b.marketValue - a.marketValue);

  const totalPnL = totalValue - totalCost;
  const totalPnLPercent = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

  return {
    positions,
    summary: {
      positionsCount: positions.length,
      totalValue: Number(totalValue.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      totalPnL: Number(totalPnL.toFixed(2)),
      totalPnLPercent: Number(totalPnLPercent.toFixed(2)),
      totalDayPnL: Number(totalDayPnL.toFixed(2))
    },
    meta
  };
}

/**
 * Evaluate active price alerts against current market quotes and persist triggered state.
 * @param {ReturnType<import('./workspaceStore.js').createWorkspaceStore>} workspaceStore
 * @param {ReturnType<import('./stockService.js').createStockService>} stockService
 */
export async function evaluatePriceAlerts(workspaceStore, stockService) {
  const alerts = await workspaceStore.getAlerts();
  if (alerts.length === 0) {
    return { alerts: [], newlyTriggered: [] };
  }

  const uniqueTickers = [...new Set(alerts.map((a) => a.ticker))];
  let quoteMap = new Map();

  try {
    const { stocks } = await stockService.getQuotes({ symbols: uniqueTickers.join(',') });
    quoteMap = new Map(stocks.map((q) => [q.ticker, q]));
  } catch {
    // Preserve alert list even if an external quote lookup fails
  }

  const matchesToTrigger = [];
  for (const alert of alerts) {
    if (alert.triggered) continue;
    const quote = quoteMap.get(alert.ticker);
    if (!quote) continue;

    const hit =
      (alert.condition === 'above' && quote.price >= alert.targetPrice) ||
      (alert.condition === 'below' && quote.price <= alert.targetPrice);

    if (hit) {
      matchesToTrigger.push({ id: alert.id, price: quote.price });
    }
  }

  const newlyTriggered = await workspaceStore.markAlertsTriggered(matchesToTrigger);
  const refreshedAlerts = await workspaceStore.getAlerts();

  const enrichedAlerts = refreshedAlerts.map((alert) => {
    const quote = quoteMap.get(alert.ticker);
    const currentPrice = quote?.price ?? null;
    const distancePercent =
      currentPrice && currentPrice > 0
        ? Number((((alert.targetPrice - currentPrice) / currentPrice) * 100).toFixed(2))
        : null;

    return {
      ...alert,
      name: quote?.name || alert.ticker,
      currentPrice,
      distancePercent
    };
  });

  return {
    alerts: enrichedAlerts,
    newlyTriggered
  };
}
