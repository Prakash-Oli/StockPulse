import {
  clearServerCache,
  createAlert,
  deleteAlert,
  deleteHolding,
  evaluateAlerts,
  fetchAlerts,
  fetchIntradaySeries,
  fetchPortfolio,
  fetchQuotes,
  fetchSectors,
  saveHolding,
  searchStocksApi
} from './api.js';
import {
  buildSparklineSvg,
  destroyActiveChart,
  renderAllocationChart,
  renderDetailChart
} from './charts.js';
import { getSavedTheme, getWatchlist, saveTheme, saveWatchlist } from './storage.js';

const state = {
  activeView: 'market',
  sectors: [],
  activeCategory: 'popular',
  activeQuery: '',
  sortBy: 'default',
  stocks: [],
  meta: null,
  selectedForCompare: new Set(),
  watchlist: getWatchlist(),
  portfolio: { positions: [], summary: { positionsCount: 0, totalValue: 0, totalCost: 0, totalPnL: 0, totalPnLPercent: 0, totalDayPnL: 0 } },
  alerts: [],
  activeChartTicker: null,
  activeChartRange: '1D'
};

const el = {
  modeBadge: document.getElementById('modeBadge'),
  modeBadgeText: document.getElementById('modeBadgeText'),
  searchInput: document.getElementById('searchInput'),
  searchSubmitBtn: document.getElementById('searchSubmitBtn'),
  searchDropdown: document.getElementById('searchDropdown'),
  refreshBtn: document.getElementById('refreshBtn'),
  clearCacheBtn: document.getElementById('clearCacheBtn'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIconSun: document.getElementById('themeIconSun'),
  themeIconMoon: document.getElementById('themeIconMoon'),
  workspaceTabs: document.querySelectorAll('.workspace-tab'),
  navPortfolioBadge: document.getElementById('navPortfolioBadge'),
  navAlertsBadge: document.getElementById('navAlertsBadge'),
  marketView: document.getElementById('marketView'),
  portfolioView: document.getElementById('portfolioView'),
  alertsView: document.getElementById('alertsView'),
  sectorNav: document.getElementById('sectorNav'),
  sortSelect: document.getElementById('sortSelect'),
  compareBtn: document.getElementById('compareBtn'),
  compareCount: document.getElementById('compareCount'),
  loadingState: document.getElementById('loadingState'),
  stocksGrid: document.getElementById('stocksGrid'),
  metricCount: document.getElementById('metricCount'),
  metricSource: document.getElementById('metricSource'),
  metricBreadth: document.getElementById('metricBreadth'),
  metricAvgMove: document.getElementById('metricAvgMove'),
  metricVolatility: document.getElementById('metricVolatility'),
  portTotalValue: document.getElementById('portTotalValue'),
  portPositionsCount: document.getElementById('portPositionsCount'),
  portTotalCost: document.getElementById('portTotalCost'),
  portTotalPnL: document.getElementById('portTotalPnL'),
  portTotalPnLPct: document.getElementById('portTotalPnLPct'),
  portDayPnL: document.getElementById('portDayPnL'),
  holdingForm: document.getElementById('holdingForm'),
  holdingTicker: document.getElementById('holdingTicker'),
  holdingShares: document.getElementById('holdingShares'),
  holdingCost: document.getElementById('holdingCost'),
  portfolioTableWrap: document.getElementById('portfolioTableWrap'),
  allocationChartCanvas: document.getElementById('allocationChartCanvas'),
  allocationLegend: document.getElementById('allocationLegend'),
  alertForm: document.getElementById('alertForm'),
  alertTicker: document.getElementById('alertTicker'),
  alertCondition: document.getElementById('alertCondition'),
  alertTargetPrice: document.getElementById('alertTargetPrice'),
  evaluateAlertsBtn: document.getElementById('evaluateAlertsBtn'),
  alertsList: document.getElementById('alertsList'),
  chartModal: document.getElementById('chartModal'),
  chartModalBody: document.getElementById('chartModalBody'),
  closeChartModal: document.getElementById('closeChartModal'),
  compareModal: document.getElementById('compareModal'),
  compareModalBody: document.getElementById('compareModalBody'),
  closeCompareModal: document.getElementById('closeCompareModal'),
  quickModal: document.getElementById('quickModal'),
  quickModalBody: document.getElementById('quickModalBody'),
  closeQuickModal: document.getElementById('closeQuickModal'),
  toastContainer: document.getElementById('toastContainer')
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrency(val) {
  const num = Number(val || 0);
  const abs = Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return num < 0 ? `-$${abs}` : `$${abs}`;
}

function formatSignedCurrency(val) {
  const num = Number(val || 0);
  const abs = Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${num >= 0 ? '+' : '-'}$${abs}`;
}

function formatCompactMoney(val) {
  const num = Number(val || 0);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
  return `$${num.toFixed(0)}`;
}

function formatVolume(volume) {
  if (!Number.isFinite(volume)) return '0';
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(0)}K`;
  return String(volume);
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  el.themeIconSun.hidden = !isDark;
  el.themeIconMoon.hidden = isDark;
  saveTheme(theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  if (state.activeChartTicker && !el.chartModal.hidden) {
    loadAndRenderChartModal(state.activeChartTicker, state.activeChartRange);
  }
  if (state.activeView === 'portfolio') {
    renderPortfolioView();
  }
}

function switchView(viewName) {
  state.activeView = viewName;
  el.workspaceTabs.forEach((tab) => {
    const active = tab.dataset.view === viewName;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  el.marketView.hidden = viewName !== 'market';
  el.portfolioView.hidden = viewName !== 'portfolio';
  el.alertsView.hidden = viewName !== 'alerts';

  if (viewName === 'portfolio') {
    loadPortfolio();
  } else if (viewName === 'alerts') {
    loadAlerts();
  }
}

function setLoading(isLoading) {
  el.loadingState.hidden = !isLoading;
  el.stocksGrid.style.opacity = isLoading ? '0.55' : '1';
}

function updateModeBadge(meta) {
  if (!meta) return;
  const isLive = meta.mode === 'live';
  el.modeBadge.className = `status-pill ${isLive ? 'status-live' : 'status-demo'}`;
  el.modeBadgeText.textContent = isLive ? 'LIVE FEED' : 'DEMO MODE';
}

function updateNavBadges() {
  el.navPortfolioBadge.textContent = formatCompactMoney(state.portfolio.summary.totalValue);
  const triggeredCount = state.alerts.filter((a) => a.triggered).length;
  const activeCount = state.alerts.length;
  el.navAlertsBadge.textContent = triggeredCount > 0 ? `${triggeredCount} hit` : String(activeCount);
  el.navAlertsBadge.classList.toggle('has-triggered', triggeredCount > 0);
}

function updateCompareUI() {
  const count = state.selectedForCompare.size;
  el.compareCount.textContent = `${count}/2`;
  el.compareBtn.disabled = count !== 2;
}

function sortStocks(stocks) {
  const copy = [...stocks];
  switch (state.sortBy) {
    case 'gainers':
      return copy.sort((a, b) => (b.change_percent ?? -999) - (a.change_percent ?? -999));
    case 'losers':
      return copy.sort((a, b) => (a.change_percent ?? 999) - (b.change_percent ?? 999));
    case 'volume':
      return copy.sort((a, b) => b.volume - a.volume);
    case 'priceDesc':
      return copy.sort((a, b) => b.price - a.price);
    default:
      return copy;
  }
}

function updateSummaryStrip(stocks, meta) {
  if (!stocks || stocks.length === 0) {
    el.metricCount.textContent = '0';
    el.metricSource.textContent = 'No active symbols';
    el.metricBreadth.textContent = '0 / 0';
    el.metricAvgMove.textContent = '0.00%';
    el.metricAvgMove.className = 'summary-value mono';
    el.metricVolatility.textContent = '0';
    return;
  }

  const gainers = stocks.filter((s) => s.day_change >= 0).length;
  const losers = stocks.length - gainers;
  const validPercents = stocks.map((s) => s.change_percent).filter((p) => p !== null);
  const avgMove =
    validPercents.length > 0
      ? validPercents.reduce((sum, val) => sum + val, 0) / validPercents.length
      : 0;
  const volatileCount = stocks.filter((s) => s.is_high_volatility).length;

  el.metricCount.textContent = String(stocks.length);
  el.metricSource.textContent = meta?.cached ? 'Served from cache' : 'Fresh snapshot';
  el.metricBreadth.textContent = `${gainers} Up · ${losers} Down`;
  el.metricAvgMove.textContent = `${avgMove >= 0 ? '+' : ''}${avgMove.toFixed(2)}%`;
  el.metricAvgMove.className = `summary-value mono ${avgMove >= 0 ? 'is-gain' : 'is-loss'}`;
  el.metricVolatility.textContent = String(volatileCount);
}

function renderSectorNav() {
  const pills = [
    ...state.sectors.map((sector) => ({
      id: sector.id,
      label: sector.label,
      badge: sector.count
    })),
    {
      id: 'watchlist',
      label: 'Watchlist',
      badge: state.watchlist.length
    }
  ];

  el.sectorNav.innerHTML = pills
    .map(
      (pill) => `
      <button
        type="button"
        class="sector-pill ${state.activeCategory === pill.id && !state.activeQuery ? 'active' : ''}"
        data-category="${escapeHtml(pill.id)}"
      >
        <span>${escapeHtml(pill.label)}</span>
        <span class="pill-badge mono">${pill.badge}</span>
      </button>
    `
    )
    .join('');

  el.sectorNav.querySelectorAll('.sector-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeQuery = '';
      el.searchInput.value = '';
      loadStocks({ category: btn.dataset.category });
    });
  });
}

function renderStocksGrid() {
  const sorted = sortStocks(state.stocks);
  updateSummaryStrip(sorted, state.meta);

  if (sorted.length === 0) {
    el.stocksGrid.innerHTML = `
      <div class="empty-state">
        <h3>${state.activeCategory === 'watchlist' ? 'Your watchlist is empty' : 'No matching quotes'}</h3>
        <p>${
          state.activeCategory === 'watchlist'
            ? 'Star any stock card to pin it here for quick monitoring.'
            : 'Try searching for another ticker symbol or switch sectors.'
        }</p>
        <button type="button" id="resetViewBtn" class="btn btn-primary">View All Movers</button>
      </div>
    `;
    document.getElementById('resetViewBtn')?.addEventListener('click', () => {
      loadStocks({ category: 'popular' });
    });
    return;
  }

  const heldTickers = new Set(state.portfolio.positions.map((p) => p.ticker));
  const alertsByTicker = new Map();
  state.alerts.forEach((a) => {
    const arr = alertsByTicker.get(a.ticker) || [];
    arr.push(a);
    alertsByTicker.set(a.ticker, arr);
  });

  el.stocksGrid.innerHTML = '';

  sorted.forEach((stock, idx) => {
    const isGain = stock.day_change >= 0;
    const trendClass = isGain ? 'is-gain' : 'is-loss';
    const sign = isGain ? '+' : '';
    const pctText = stock.change_percent !== null ? `${sign}${stock.change_percent.toFixed(2)}%` : 'N/A';
    const inWatchlist = state.watchlist.includes(stock.ticker);
    const inCompare = state.selectedForCompare.has(stock.ticker);
    const isHeld = heldTickers.has(stock.ticker);
    const tickerAlerts = alertsByTicker.get(stock.ticker) || [];
    const hasAlert = tickerAlerts.length > 0;
    const hasTriggeredAlert = tickerAlerts.some((a) => a.triggered);

    const rangeSpan = stock.day_high - stock.day_low;
    const rangePct =
      rangeSpan > 0
        ? Math.min(100, Math.max(0, ((stock.price - stock.day_low) / rangeSpan) * 100))
        : 50;

    const card = document.createElement('article');
    card.className = `stock-card ${stock.is_high_volatility ? 'high-volatility' : ''}`;
    card.style.animationDelay = `${Math.min(idx, 8) * 35}ms`;
    card.tabIndex = 0;
    card.setAttribute('aria-label', `${stock.ticker} ${stock.name}, price $${stock.price.toFixed(2)}`);

    card.innerHTML = `
      <div class="card-top">
        <div class="card-tags">
          <span class="tag tag-sector">${escapeHtml(stock.sector)}</span>
          ${stock.is_high_volatility ? '<span class="tag tag-volatile">Volatile &ge;5%</span>' : ''}
          ${state.meta?.cached ? '<span class="tag tag-cached">Cached</span>' : ''}
        </div>
        <div class="card-actions">
          <button
            type="button"
            class="icon-toggle ${isHeld ? 'active-holding' : ''}"
            data-action="holding"
            data-ticker="${escapeHtml(stock.ticker)}"
            title="${isHeld ? 'Update portfolio position' : 'Add to portfolio'}"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
          </button>
          <button
            type="button"
            class="icon-toggle ${hasTriggeredAlert ? 'alert-triggered' : hasAlert ? 'active-alert' : ''}"
            data-action="alert"
            data-ticker="${escapeHtml(stock.ticker)}"
            title="${hasAlert ? `${tickerAlerts.length} price alert(s) active` : 'Set price alert'}"
          >
            <svg viewBox="0 0 24 24" fill="${hasAlert ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </button>
          <button
            type="button"
            class="icon-toggle ${inCompare ? 'active-compare' : ''}"
            data-action="compare"
            data-ticker="${escapeHtml(stock.ticker)}"
            title="${inCompare ? 'Remove from comparison' : 'Select for comparison'}"
            aria-pressed="${inCompare}"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
          </button>
          <button
            type="button"
            class="icon-toggle ${inWatchlist ? 'active-watchlist' : ''}"
            data-action="watchlist"
            data-ticker="${escapeHtml(stock.ticker)}"
            title="${inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}"
            aria-pressed="${inWatchlist}"
          >
            <svg viewBox="0 0 24 24" fill="${inWatchlist ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </button>
        </div>
      </div>

      <div class="card-identity">
        <div>
          <div class="ticker-symbol mono">${escapeHtml(stock.ticker)}</div>
          <div class="company-name">${escapeHtml(stock.name)}</div>
        </div>
        ${buildSparklineSvg(stock.sparkline, isGain, stock.ticker)}
      </div>

      <div class="card-price-row">
        <div class="stock-price mono">$${stock.price.toFixed(2)}</div>
        <span class="change-pill mono ${trendClass}">
          ${isGain ? '&#9650;' : '&#9660;'} ${sign}${stock.day_change.toFixed(2)} (${pctText})
        </span>
      </div>

      <div class="range-meter">
        <div class="range-labels mono">
          <span>L $${stock.day_low.toFixed(2)}</span>
          <span>Day Range</span>
          <span>H $${stock.day_high.toFixed(2)}</span>
        </div>
        <div class="range-track">
          <div class="range-fill" style="width: ${rangePct.toFixed(1)}%"></div>
          <div class="range-thumb" style="left: ${rangePct.toFixed(1)}%"></div>
        </div>
      </div>

      <div class="card-stats">
        <div class="stat-item">
          <span class="stat-label">Prev Close</span>
          <span class="stat-value mono">$${stock.previous_close_price.toFixed(2)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Volume</span>
          <span class="stat-value mono">${formatVolume(stock.volume)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Updated</span>
          <span class="stat-value mono">${new Date(stock.last_trade_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>
    `;

    card.addEventListener('click', (event) => {
      const actionBtn = event.target.closest('[data-action]');
      if (actionBtn) {
        event.stopPropagation();
        const ticker = actionBtn.dataset.ticker;
        const action = actionBtn.dataset.action;
        if (action === 'watchlist') toggleWatchlist(ticker);
        else if (action === 'compare') toggleCompare(ticker);
        else if (action === 'holding') openQuickHoldingModal(stock);
        else if (action === 'alert') openQuickAlertModal(stock);
        return;
      }
      openChartModal(stock.ticker);
    });

    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target === card) {
        openChartModal(stock.ticker);
      }
    });

    el.stocksGrid.appendChild(card);
  });
}

function toggleWatchlist(ticker) {
  const index = state.watchlist.indexOf(ticker);
  if (index >= 0) {
    state.watchlist.splice(index, 1);
    showToast(`Removed ${ticker} from watchlist`);
  } else {
    state.watchlist.push(ticker);
    showToast(`Added ${ticker} to watchlist`);
  }
  saveWatchlist(state.watchlist);
  renderSectorNav();

  if (state.activeCategory === 'watchlist') {
    loadStocks({ category: 'watchlist' });
  } else {
    renderStocksGrid();
  }
}

function toggleCompare(ticker) {
  if (state.selectedForCompare.has(ticker)) {
    state.selectedForCompare.delete(ticker);
  } else {
    if (state.selectedForCompare.size >= 2) {
      const oldest = state.selectedForCompare.values().next().value;
      state.selectedForCompare.delete(oldest);
    }
    state.selectedForCompare.add(ticker);
  }
  updateCompareUI();
  renderStocksGrid();
}

async function loadStocks({ category = state.activeCategory, symbols = state.activeQuery, refresh = false } = {}) {
  state.activeCategory = category;
  state.activeQuery = symbols;
  renderSectorNav();

  if (category === 'watchlist' && !symbols) {
    if (state.watchlist.length === 0) {
      state.stocks = [];
      state.meta = { mode: state.meta?.mode || 'demo', cached: false };
      renderStocksGrid();
      return;
    }
    symbols = state.watchlist.join(',');
  }

  setLoading(true);
  try {
    const result = await fetchQuotes({ category, symbols, refresh });
    state.stocks = result.stocks;
    state.meta = result.meta;
    updateModeBadge(result.meta);
    renderStocksGrid();
    await checkTriggeredAlerts(true);
  } catch (error) {
    el.stocksGrid.innerHTML = `
      <div class="empty-state">
        <h3>Unable to load market quotes</h3>
        <p>${escapeHtml(error.message)}</p>
        <button type="button" id="retryBtn" class="btn btn-primary">Retry</button>
      </div>
    `;
    document.getElementById('retryBtn')?.addEventListener('click', () => {
      loadStocks({ category: 'popular', symbols: '' });
    });
  } finally {
    setLoading(false);
  }
}

// Portfolio Tracker
async function loadPortfolio() {
  try {
    const report = await fetchPortfolio();
    state.portfolio = report;
    updateNavBadges();
    renderPortfolioView();
    if (state.activeView === 'market') {
      renderStocksGrid();
    }
  } catch (error) {
    showToast(error.message);
  }
}

function renderPortfolioView() {
  const { positions, summary } = state.portfolio;

  el.portTotalValue.textContent = formatCurrency(summary.totalValue);
  el.portPositionsCount.textContent = `${summary.positionsCount} position${summary.positionsCount === 1 ? '' : 's'} held`;
  el.portTotalCost.textContent = formatCurrency(summary.totalCost);

  el.portTotalPnL.textContent = formatSignedCurrency(summary.totalPnL);
  el.portTotalPnL.className = `summary-value mono ${summary.totalPnL >= 0 ? 'is-gain' : 'is-loss'}`;
  el.portTotalPnLPct.textContent = `${summary.totalPnLPercent >= 0 ? '+' : ''}${summary.totalPnLPercent.toFixed(2)}% return`;

  el.portDayPnL.textContent = formatSignedCurrency(summary.totalDayPnL);
  el.portDayPnL.className = `summary-value mono ${summary.totalDayPnL >= 0 ? 'is-gain' : 'is-loss'}`;

  if (positions.length === 0) {
    el.portfolioTableWrap.innerHTML = `
      <div class="empty-state" style="margin: 0.5rem auto;">
        <h3>No holdings yet</h3>
        <p>Add a position above or click the portfolio icon on any stock card to start tracking your P&amp;L.</p>
      </div>
    `;
    el.allocationLegend.innerHTML = '';
    const ctx = el.allocationChartCanvas.getContext('2d');
    ctx.clearRect(0, 0, el.allocationChartCanvas.width, el.allocationChartCanvas.height);
    return;
  }

  el.portfolioTableWrap.innerHTML = `
    <table class="portfolio-table">
      <thead>
        <tr>
          <th>Asset</th>
          <th>Shares</th>
          <th>Avg Cost</th>
          <th>Price</th>
          <th>Value</th>
          <th>Unrealized P&amp;L</th>
          <th style="text-align:right;">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${positions
          .map((pos) => {
            const isGain = pos.unrealizedPnL >= 0;
            const sign = isGain ? '+' : '';
            return `
              <tr>
                <td>
                  <div class="mono" style="font-weight:700;">${escapeHtml(pos.ticker)}</div>
                  <div style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(pos.name)}</div>
                </td>
                <td class="mono">${pos.shares}</td>
                <td class="mono">$${pos.avgCost.toFixed(2)}</td>
                <td class="mono">$${pos.currentPrice.toFixed(2)}</td>
                <td class="mono" style="font-weight:600;">${formatCurrency(pos.marketValue)}</td>
                <td class="mono ${isGain ? 'is-gain' : 'is-loss'}" style="font-weight:600;">
                  ${formatSignedCurrency(pos.unrealizedPnL)} (${sign}${pos.unrealizedPnLPercent.toFixed(2)}%)
                </td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-ghost btn-xs" data-edit-holding="${escapeHtml(pos.ticker)}">Edit</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-remove-holding="${escapeHtml(pos.ticker)}">Remove</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('')}
      </tbody>
    </table>
  `;

  el.portfolioTableWrap.querySelectorAll('[data-edit-holding]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pos = positions.find((p) => p.ticker === btn.dataset.editHolding);
      if (!pos) return;
      el.holdingTicker.value = pos.ticker;
      el.holdingShares.value = pos.shares;
      el.holdingCost.value = pos.avgCost;
      el.holdingShares.focus();
    });
  });

  el.portfolioTableWrap.querySelectorAll('[data-remove-holding]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ticker = btn.dataset.removeHolding;
      try {
        const report = await deleteHolding(ticker);
        state.portfolio = report;
        updateNavBadges();
        renderPortfolioView();
        showToast(`Removed ${ticker} from portfolio`);
      } catch (error) {
        showToast(error.message);
      }
    });
  });

  const legendItems = renderAllocationChart(el.allocationChartCanvas, positions);
  el.allocationLegend.innerHTML = legendItems
    .map(
      (item) => `
      <div class="legend-row">
        <span class="legend-left">
          <span class="legend-swatch" style="background:${item.color}"></span>
          <span class="mono" style="font-weight:600;">${escapeHtml(item.ticker)}</span>
        </span>
        <span class="mono" style="color:var(--text-secondary);">${item.allocationPercent.toFixed(1)}%</span>
      </div>
    `
    )
    .join('');
}

// Price Alerts
async function loadAlerts() {
  try {
    const res = await fetchAlerts();
    state.alerts = res.alerts || [];
    updateNavBadges();
    renderAlertsView();
    if (state.activeView === 'market') {
      renderStocksGrid();
    }
  } catch (error) {
    showToast(error.message);
  }
}

async function checkTriggeredAlerts(silent = false) {
  try {
    const res = await evaluateAlerts();
    state.alerts = res.alerts || [];
    updateNavBadges();

    if (res.newlyTriggered && res.newlyTriggered.length > 0) {
      res.newlyTriggered.forEach((a) => {
        showToast(`Alert triggered: ${a.ticker} hit $${a.triggeredPrice.toFixed(2)} (target ${a.condition === 'above' ? '>=' : '<='} $${a.targetPrice.toFixed(2)})`);
      });
    } else if (!silent) {
      showToast('All price alerts evaluated');
    }

    if (state.activeView === 'alerts') {
      renderAlertsView();
    } else if (state.activeView === 'market') {
      renderStocksGrid();
    }
  } catch (error) {
    if (!silent) showToast(error.message);
  }
}

function renderAlertsView() {
  if (state.alerts.length === 0) {
    el.alertsList.innerHTML = `
      <div class="empty-state" style="margin: 0.5rem auto;">
        <h3>No price alerts configured</h3>
        <p>Create a target price alert above or click the bell icon on any stock card.</p>
      </div>
    `;
    return;
  }

  el.alertsList.innerHTML = state.alerts
    .map((alert) => {
      const symbolDir = alert.condition === 'above' ? '&ge;' : '&le;';
      const distText =
        alert.distancePercent !== null
          ? `${alert.distancePercent >= 0 ? '+' : ''}${alert.distancePercent.toFixed(2)}% from current`
          : 'Current price unavailable';
      return `
        <article class="alert-card ${alert.triggered ? 'is-triggered' : ''}">
          <div class="alert-card-top">
            <div>
              <span class="mono" style="font-weight:700; font-size:1.05rem;">${escapeHtml(alert.ticker)}</span>
              <span style="font-size:0.8rem; color:var(--text-muted); margin-left:0.35rem;">${escapeHtml(alert.name || '')}</span>
            </div>
            <span class="alert-status-pill ${alert.triggered ? 'alert-triggered-badge' : 'alert-watching'}">
              ${alert.triggered ? 'TRIGGERED' : 'WATCHING'}
            </span>
          </div>
          <div class="alert-target-row">
            <span style="font-size:0.88rem; color:var(--text-secondary);">
              Target ${symbolDir} <strong class="mono" style="color:var(--text-primary);">$${alert.targetPrice.toFixed(2)}</strong>
            </span>
            <span class="mono" style="font-size:0.82rem; color:var(--text-muted);">
              ${alert.currentPrice !== null ? `Now $${alert.currentPrice.toFixed(2)}` : ''}
            </span>
          </div>
          <div class="alert-card-top" style="font-size:0.78rem; color:var(--text-muted);">
            <span>${alert.triggered && alert.triggeredPrice ? `Hit at $${alert.triggeredPrice.toFixed(2)}` : distText}</span>
            <button type="button" class="btn btn-ghost btn-xs" data-delete-alert="${escapeHtml(alert.id)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');

  el.alertsList.querySelectorAll('[data-delete-alert]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await deleteAlert(btn.dataset.deleteAlert);
        state.alerts = res.alerts || [];
        updateNavBadges();
        renderAlertsView();
        showToast('Alert deleted');
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

function openQuickHoldingModal(stock) {
  const existing = state.portfolio.positions.find((p) => p.ticker === stock.ticker);
  el.quickModal.hidden = false;
  el.quickModalBody.innerHTML = `
    <h2 id="quickModalTitle">${existing ? 'Update' : 'Add'} ${escapeHtml(stock.ticker)} Position</h2>
    <p class="panel-sub">${escapeHtml(stock.name)} &bull; Current price <strong class="mono">$${stock.price.toFixed(2)}</strong></p>
    <form id="quickHoldingForm" class="stack-form">
      <div class="form-field">
        <label for="qhShares">Shares</label>
        <input type="number" id="qhShares" value="${existing ? existing.shares : 10}" step="any" min="0.0001" required />
      </div>
      <div class="form-field">
        <label for="qhCost">Average Buy Price ($)</label>
        <input type="number" id="qhCost" value="${existing ? existing.avgCost : stock.price.toFixed(2)}" step="0.01" min="0.01" required />
      </div>
      <button type="submit" class="btn btn-primary">Save to Portfolio</button>
    </form>
  `;

  document.getElementById('quickHoldingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const shares = Number(document.getElementById('qhShares').value);
    const avgCost = Number(document.getElementById('qhCost').value);
    try {
      const report = await saveHolding({ ticker: stock.ticker, shares, avgCost });
      state.portfolio = report;
      updateNavBadges();
      renderStocksGrid();
      el.quickModal.hidden = true;
      showToast(`Saved ${shares} shares of ${stock.ticker}`);
    } catch (error) {
      showToast(error.message);
    }
  });
}

function openQuickAlertModal(stock) {
  const suggestedAbove = (stock.price * 1.03).toFixed(2);
  el.quickModal.hidden = false;
  el.quickModalBody.innerHTML = `
    <h2 id="quickModalTitle">Set Alert for ${escapeHtml(stock.ticker)}</h2>
    <p class="panel-sub">${escapeHtml(stock.name)} &bull; Current price <strong class="mono">$${stock.price.toFixed(2)}</strong></p>
    <form id="quickAlertForm" class="stack-form">
      <div class="form-field">
        <label for="qaCondition">Condition</label>
        <select id="qaCondition">
          <option value="above">Price rises above (&ge;)</option>
          <option value="below">Price drops below (&le;)</option>
        </select>
      </div>
      <div class="form-field">
        <label for="qaTarget">Target Price ($)</label>
        <input type="number" id="qaTarget" value="${suggestedAbove}" step="0.01" min="0.01" required />
      </div>
      <button type="submit" class="btn btn-primary">Create Price Alert</button>
    </form>
  `;

  document.getElementById('quickAlertForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const condition = document.getElementById('qaCondition').value;
    const targetPrice = Number(document.getElementById('qaTarget').value);
    try {
      const res = await createAlert({ ticker: stock.ticker, condition, targetPrice });
      state.alerts = res.alerts || [];
      updateNavBadges();
      renderStocksGrid();
      el.quickModal.hidden = true;
      showToast(`Alert set for ${stock.ticker} ${condition} $${targetPrice.toFixed(2)}`);
      if (res.newlyTriggered?.length) {
        await checkTriggeredAlerts(true);
      }
    } catch (error) {
      showToast(error.message);
    }
  });
}

async function openChartModal(ticker) {
  state.activeChartTicker = ticker;
  state.activeChartRange = '1D';
  el.chartModal.hidden = false;
  await loadAndRenderChartModal(ticker, '1D');
}

async function loadAndRenderChartModal(ticker, range) {
  state.activeChartRange = range;
  el.chartModalBody.innerHTML = `
    <div class="loading-banner" style="margin: 1rem 0;">
      <div class="spinner"></div>
      <span>Loading ${escapeHtml(ticker)} ${escapeHtml(range)} series...</span>
    </div>
  `;

  try {
    const data = await fetchIntradaySeries(ticker, range);
    const { quote, series } = data;
    const isGain = quote.day_change >= 0;
    const sign = isGain ? '+' : '';
    const pctText = quote.change_percent !== null ? `${sign}${quote.change_percent.toFixed(2)}%` : 'N/A';

    const first = series[0] || {};
    const last = series[series.length - 1] || {};
    const high = Math.max(...series.map((p) => p.high));
    const low = Math.min(...series.map((p) => p.low));

    el.chartModalBody.innerHTML = `
      <div class="chart-modal-header">
        <div>
          <div class="card-tags" style="margin-bottom: 0.45rem;">
            <span class="tag tag-sector">${escapeHtml(quote.sector)}</span>
            ${quote.is_high_volatility ? '<span class="tag tag-volatile">High Volatility</span>' : ''}
          </div>
          <h2 id="chartModalTitle" class="mono">${escapeHtml(quote.ticker)} <span style="font-weight: 500; color: var(--text-secondary); font-family: Inter, sans-serif;">— ${escapeHtml(quote.name)}</span></h2>
          <div style="display:flex; align-items:baseline; gap:0.75rem; margin-top:0.45rem;">
            <span class="stock-price mono">$${quote.price.toFixed(2)}</span>
            <span class="change-pill mono ${isGain ? 'is-gain' : 'is-loss'}">${isGain ? '&#9650;' : '&#9660;'} ${sign}${quote.day_change.toFixed(2)} (${pctText})</span>
          </div>
        </div>
        <div class="chart-timeframe-pills" role="group" aria-label="Chart timeframe">
          ${['1D', '1W', '1M']
            .map(
              (r) =>
                `<button type="button" class="range-btn ${r === range ? 'active' : ''}" data-range="${r}">${r}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="chart-canvas-wrap">
        <canvas id="detailChartCanvas"></canvas>
      </div>

      <div class="chart-ohlc-grid">
        <div class="stat-item"><span class="stat-label">Period Open</span><span class="stat-value mono">$${Number(first.open || quote.previous_close_price).toFixed(2)}</span></div>
        <div class="stat-item"><span class="stat-label">Period High</span><span class="stat-value mono">$${high.toFixed(2)}</span></div>
        <div class="stat-item"><span class="stat-label">Period Low</span><span class="stat-value mono">$${low.toFixed(2)}</span></div>
        <div class="stat-item"><span class="stat-label">Latest Close</span><span class="stat-value mono">$${Number(last.close || quote.price).toFixed(2)}</span></div>
        <div class="stat-item"><span class="stat-label">Volume</span><span class="stat-value mono">${formatVolume(quote.volume)}</span></div>
      </div>
    `;

    el.chartModalBody.querySelectorAll('.range-btn').forEach((btn) => {
      btn.addEventListener('click', () => loadAndRenderChartModal(ticker, btn.dataset.range));
    });

    const canvas = document.getElementById('detailChartCanvas');
    renderDetailChart(canvas, series, isGain, range);
  } catch (error) {
    el.chartModalBody.innerHTML = `
      <h2 id="chartModalTitle">${escapeHtml(ticker)}</h2>
      <p style="color: var(--loss); margin-top: 0.75rem;">${escapeHtml(error.message)}</p>
    `;
  }
}

async function openCompareModal() {
  const tickers = Array.from(state.selectedForCompare);
  if (tickers.length !== 2) return;

  el.compareModal.hidden = false;
  el.compareModalBody.innerHTML = `
    <div class="loading-banner" style="margin: 1rem 0;">
      <div class="spinner"></div>
      <span>Comparing ${escapeHtml(tickers.join(' vs '))}...</span>
    </div>
  `;

  try {
    const result = await fetchQuotes({ symbols: tickers.join(',') });
    const [a, b] = result.stocks;
    if (!a || !b) {
      throw new Error('Could not retrieve both selected quotes.');
    }

    const perfWinner = (a.change_percent ?? -999) >= (b.change_percent ?? -999) ? a.ticker : b.ticker;
    const totalPrice = a.price + b.price || 1;
    const totalVol = a.volume + b.volume || 1;

    const renderColumn = (stock) => {
      const isGain = stock.day_change >= 0;
      const sign = isGain ? '+' : '';
      const pct = stock.change_percent !== null ? `${sign}${stock.change_percent.toFixed(2)}%` : 'N/A';
      return `
        <div class="compare-card ${stock.ticker === perfWinner ? 'winner' : ''}">
          ${stock.ticker === perfWinner ? '<span class="winner-badge">Session Leader</span>' : ''}
          <div>
            <div class="ticker-symbol mono">${escapeHtml(stock.ticker)}</div>
            <div class="company-name">${escapeHtml(stock.name)} &bull; ${escapeHtml(stock.sector)}</div>
          </div>
          <div class="stock-price mono">$${stock.price.toFixed(2)}</div>
          <span class="change-pill mono ${isGain ? 'is-gain' : 'is-loss'}" style="align-self:flex-start;">
            ${isGain ? '&#9650;' : '&#9660;'} ${sign}${stock.day_change.toFixed(2)} (${pct})
          </span>
          <div class="card-stats">
            <div class="stat-item"><span class="stat-label">Day High</span><span class="stat-value mono">$${stock.day_high.toFixed(2)}</span></div>
            <div class="stat-item"><span class="stat-label">Day Low</span><span class="stat-value mono">$${stock.day_low.toFixed(2)}</span></div>
            <div class="stat-item"><span class="stat-label">Volume</span><span class="stat-value mono">${formatVolume(stock.volume)}</span></div>
          </div>
        </div>
      `;
    };

    el.compareModalBody.innerHTML = `
      <h2 id="compareModalTitle">Side-by-Side Comparison</h2>
      <div class="compare-grid">
        ${renderColumn(a)}
        ${renderColumn(b)}
      </div>
      <div class="compare-bars">
        <div class="compare-bar-row">
          <span class="stat-label">Share Price Split</span>
          <div class="compare-bar-track" title="${escapeHtml(a.ticker)} vs ${escapeHtml(b.ticker)} price ratio">
            <div class="compare-bar-a" style="width:${((a.price / totalPrice) * 100).toFixed(1)}%"></div>
            <div class="compare-bar-b" style="width:${((b.price / totalPrice) * 100).toFixed(1)}%"></div>
          </div>
        </div>
        <div class="compare-bar-row">
          <span class="stat-label">Volume Share</span>
          <div class="compare-bar-track" title="${escapeHtml(a.ticker)} vs ${escapeHtml(b.ticker)} volume ratio">
            <div class="compare-bar-a" style="width:${((a.volume / totalVol) * 100).toFixed(1)}%"></div>
            <div class="compare-bar-b" style="width:${((b.volume / totalVol) * 100).toFixed(1)}%"></div>
          </div>
        </div>
      </div>
    `;

    state.selectedForCompare.clear();
    updateCompareUI();
    renderStocksGrid();
  } catch (error) {
    el.compareModalBody.innerHTML = `
      <h2 id="compareModalTitle">Comparison Error</h2>
      <p style="color: var(--loss); margin-top: 0.75rem;">${escapeHtml(error.message)}</p>
    `;
  }
}

let searchDebounceTimer = null;
function bindSearch() {
  const submitSearch = () => {
    const raw = el.searchInput.value.trim();
    el.searchDropdown.hidden = true;
    switchView('market');
    if (!raw) {
      loadStocks({ category: 'popular', symbols: '' });
      return;
    }
    loadStocks({ category: 'custom', symbols: raw });
  };

  el.searchSubmitBtn.addEventListener('click', submitSearch);
  el.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitSearch();
  });

  el.searchInput.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    const q = el.searchInput.value.trim();
    if (!q) {
      el.searchDropdown.hidden = true;
      return;
    }

    searchDebounceTimer = setTimeout(async () => {
      try {
        const data = await searchStocksApi(q);
        if (!data.results || data.results.length === 0) {
          el.searchDropdown.hidden = true;
          return;
        }

        el.searchDropdown.innerHTML = data.results
          .map((item) => {
            const isGain = item.day_change >= 0;
            return `
              <button type="button" class="search-item" data-ticker="${escapeHtml(item.ticker)}">
                <span class="search-item-main">
                  <span class="search-item-ticker mono">${escapeHtml(item.ticker)}</span>
                  <span class="search-item-name">${escapeHtml(item.name)}</span>
                </span>
                <span class="search-item-price mono ${isGain ? 'is-gain' : 'is-loss'}">
                  $${item.price.toFixed(2)} (${isGain ? '+' : ''}${(item.change_percent ?? 0).toFixed(2)}%)
                </span>
              </button>
            `;
          })
          .join('');
        el.searchDropdown.hidden = false;

        el.searchDropdown.querySelectorAll('.search-item').forEach((itemBtn) => {
          itemBtn.addEventListener('click', () => {
            const ticker = itemBtn.dataset.ticker;
            el.searchInput.value = ticker;
            el.searchDropdown.hidden = true;
            switchView('market');
            loadStocks({ category: 'custom', symbols: ticker });
          });
        });
      } catch {
        el.searchDropdown.hidden = true;
      }
    }, 180);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      el.searchDropdown.hidden = true;
    }
  });
}

function closeModals() {
  if (!el.chartModal.hidden) {
    el.chartModal.hidden = true;
    destroyActiveChart();
  }
  if (!el.compareModal.hidden) {
    el.compareModal.hidden = true;
  }
  if (!el.quickModal.hidden) {
    el.quickModal.hidden = true;
  }
}

async function init() {
  applyTheme(getSavedTheme());
  updateCompareUI();
  bindSearch();

  el.workspaceTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  el.themeToggleBtn.addEventListener('click', toggleTheme);
  el.refreshBtn.addEventListener('click', () => {
    if (state.activeView === 'portfolio') {
      loadPortfolio();
      showToast('Portfolio refreshed');
    } else if (state.activeView === 'alerts') {
      checkTriggeredAlerts(false);
    } else {
      loadStocks({ refresh: true });
      showToast('Quotes refreshed');
    }
  });
  el.clearCacheBtn.addEventListener('click', async () => {
    try {
      const res = await clearServerCache();
      showToast(`Cleared ${res.clearedEntries} cached response(s)`);
    } catch (error) {
      showToast(error.message);
    }
  });
  el.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderStocksGrid();
  });
  el.compareBtn.addEventListener('click', openCompareModal);
  el.closeChartModal.addEventListener('click', closeModals);
  el.closeCompareModal.addEventListener('click', closeModals);
  el.closeQuickModal.addEventListener('click', closeModals);
  [el.chartModal, el.compareModal, el.quickModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModals();
    });
  });

  el.holdingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ticker = el.holdingTicker.value.trim().toUpperCase();
    const shares = Number(el.holdingShares.value);
    const avgCost = Number(el.holdingCost.value);
    try {
      const report = await saveHolding({ ticker, shares, avgCost });
      state.portfolio = report;
      updateNavBadges();
      renderPortfolioView();
      el.holdingForm.reset();
      showToast(`Saved ${shares} shares of ${ticker}`);
    } catch (error) {
      showToast(error.message);
    }
  });

  el.alertForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ticker = el.alertTicker.value.trim().toUpperCase();
    const condition = el.alertCondition.value;
    const targetPrice = Number(el.alertTargetPrice.value);
    try {
      const res = await createAlert({ ticker, condition, targetPrice });
      state.alerts = res.alerts || [];
      updateNavBadges();
      renderAlertsView();
      el.alertForm.reset();
      showToast(`Alert created for ${ticker} ${condition} $${targetPrice.toFixed(2)}`);
      if (res.newlyTriggered?.length) {
        await checkTriggeredAlerts(true);
      }
    } catch (error) {
      showToast(error.message);
    }
  });

  el.evaluateAlertsBtn.addEventListener('click', () => checkTriggeredAlerts(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      el.searchInput.focus();
    } else if (e.key === 'Escape') {
      el.searchDropdown.hidden = true;
      closeModals();
    }
  });

  try {
    const sectorsRes = await fetchSectors();
    state.sectors = sectorsRes.sectors || [];
  } catch {
    state.sectors = [];
  }

  renderSectorNav();
  await Promise.all([loadPortfolio(), loadAlerts()]);
  await loadStocks({ category: 'popular' });
}

document.addEventListener('DOMContentLoaded', init);
