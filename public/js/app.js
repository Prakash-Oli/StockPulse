import {
  clearServerCache,
  fetchIntradaySeries,
  fetchQuotes,
  fetchSectors,
  searchStocksApi
} from './api.js';
import { buildSparklineSvg, destroyActiveChart, renderDetailChart } from './charts.js';
import { getSavedTheme, getWatchlist, saveTheme, saveWatchlist } from './storage.js';

const state = {
  sectors: [],
  activeCategory: 'popular',
  activeQuery: '',
  sortBy: 'default',
  stocks: [],
  meta: null,
  selectedForCompare: new Set(),
  watchlist: getWatchlist(),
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
  chartModal: document.getElementById('chartModal'),
  chartModalBody: document.getElementById('chartModalBody'),
  closeChartModal: document.getElementById('closeChartModal'),
  compareModal: document.getElementById('compareModal'),
  compareModalBody: document.getElementById('compareModalBody'),
  closeCompareModal: document.getElementById('closeCompareModal'),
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
  }, 2800);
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

  el.stocksGrid.innerHTML = '';

  sorted.forEach((stock, idx) => {
    const isGain = stock.day_change >= 0;
    const trendClass = isGain ? 'is-gain' : 'is-loss';
    const sign = isGain ? '+' : '';
    const pctText = stock.change_percent !== null ? `${sign}${stock.change_percent.toFixed(2)}%` : 'N/A';
    const inWatchlist = state.watchlist.includes(stock.ticker);
    const inCompare = state.selectedForCompare.has(stock.ticker);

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
        if (actionBtn.dataset.action === 'watchlist') {
          toggleWatchlist(ticker);
        } else if (actionBtn.dataset.action === 'compare') {
          toggleCompare(ticker);
        }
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
}

async function init() {
  applyTheme(getSavedTheme());
  updateCompareUI();
  bindSearch();

  el.themeToggleBtn.addEventListener('click', toggleTheme);
  el.refreshBtn.addEventListener('click', () => {
    loadStocks({ refresh: true });
    showToast('Quotes refreshed');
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
  el.chartModal.addEventListener('click', (e) => {
    if (e.target === el.chartModal) closeModals();
  });
  el.compareModal.addEventListener('click', (e) => {
    if (e.target === el.compareModal) closeModals();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== el.searchInput) {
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
  await loadStocks({ category: 'popular' });
}

document.addEventListener('DOMContentLoaded', init);
