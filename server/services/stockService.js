import { BASE_INTRADAY_URL, BASE_QUOTE_URL, isDemoApiKey } from '../config.js';
import { DEMO_STOCKS, SECTORS, generateDeterministicSeries } from '../data/demoStocks.js';
import { ApiError } from '../middleware/errorHandler.js';
import { TTLCache } from './cache.js';

const TICKER_PATTERN = /^[A-Z0-9.-]{1,10}$/;
const MAX_SYMBOLS_PER_REQUEST = 20;

/**
 * Normalize comma- or whitespace-separated ticker input into unique uppercase symbols.
 * @param {string | string[]} input
 * @returns {string[]}
 */
export function normalizeTickers(input) {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : String(input).split(/[\s,]+/);
  const seen = new Set();
  const result = [];

  for (const item of rawList) {
    const cleaned = item.trim().toUpperCase();
    if (!cleaned || !TICKER_PATTERN.test(cleaned) || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= MAX_SYMBOLS_PER_REQUEST) break;
  }

  return result;
}

/**
 * Safely compute percentage change from day change and previous close.
 * @param {number} dayChange
 * @param {number} previousClose
 * @returns {number | null}
 */
export function calculateChangePercent(dayChange, previousClose) {
  if (
    typeof dayChange !== 'number' ||
    typeof previousClose !== 'number' ||
    !Number.isFinite(dayChange) ||
    !Number.isFinite(previousClose) ||
    previousClose === 0
  ) {
    return null;
  }
  return Number(((dayChange / previousClose) * 100).toFixed(2));
}

/**
 * Enrich a raw stock quote with computed analytics and sparkline series.
 * @param {Record<string, any>} raw
 * @param {Date} [now]
 */
export function enrichQuote(raw, now = new Date()) {
  const price = Number(raw.price ?? 0);
  const previousClose = Number(raw.previous_close_price ?? price);
  const dayChange =
    raw.day_change !== undefined && raw.day_change !== null
      ? Number(raw.day_change)
      : Number((price - previousClose).toFixed(2));
  const changePercent = calculateChangePercent(dayChange, previousClose);
  const isHighVolatility = changePercent !== null && Math.abs(changePercent) >= 5;
  const sector = raw.sector || DEMO_STOCKS[raw.ticker]?.sector || 'Market';

  const series = generateDeterministicSeries(raw.ticker, price, previousClose, '1D', now);
  const sparkline = series.slice(-16).map((point) => point.close);

  return {
    ticker: raw.ticker,
    name: raw.name || raw.ticker,
    sector,
    price: Number(price.toFixed(2)),
    day_change: Number(dayChange.toFixed(2)),
    previous_close_price: Number(previousClose.toFixed(2)),
    change_percent: changePercent,
    day_high: Number((raw.day_high ?? price).toFixed(2)),
    day_low: Number((raw.day_low ?? price).toFixed(2)),
    volume: Number(raw.volume ?? 0),
    last_trade_time: raw.last_trade_time || now.toISOString(),
    is_high_volatility: isHighVolatility,
    sparkline
  };
}

/**
 * Create a StockService instance managing live StockData.org calls,
 * Demo Mode fallbacks, normalization, and TTL caching.
 */
export function createStockService({
  apiKey = 'demo-key-here',
  cache = new TTLCache(300_000),
  fetchFn = globalThis.fetch,
  nowFn = () => new Date()
} = {}) {
  const demoMode = isDemoApiKey(apiKey);

  function getSectors() {
    return Object.values(SECTORS).map((sector) => ({
      ...sector,
      count: sector.symbols.length
    }));
  }

  async function fetchLiveQuotes(tickers) {
    const url = `${BASE_QUOTE_URL}?symbols=${encodeURIComponent(tickers.join(','))}&api_token=${encodeURIComponent(apiKey)}`;
    const response = await fetchFn(url, {
      signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
    });

    if (!response.ok) {
      throw new ApiError(502, `Upstream market API returned HTTP ${response.status}`, 'UPSTREAM_ERROR');
    }

    const payload = await response.json();
    if (payload.errors || payload.error || (payload.message && !payload.data)) {
      const details = payload.errors ? JSON.stringify(payload.errors) : payload.error?.message || payload.message;
      throw new ApiError(502, `Market API error: ${details}`, 'UPSTREAM_ERROR');
    }

    return Array.isArray(payload.data) ? payload.data : [];
  }

  async function getQuotes({ category = 'popular', symbols = '', useCache = true } = {}) {
    const resolvedCategory = SECTORS[category] ? category : 'popular';
    const requestedTickers = symbols
      ? normalizeTickers(symbols)
      : SECTORS[resolvedCategory].symbols;

    if (requestedTickers.length === 0) {
      throw new ApiError(400, 'Please provide at least one valid stock ticker symbol.', 'INVALID_SYMBOLS');
    }

    const cacheKey = `quotes:${[...requestedTickers].sort().join(',')}`;
    if (useCache) {
      const cachedStocks = cache.get(cacheKey);
      if (cachedStocks) {
        return {
          stocks: cachedStocks,
          meta: {
            mode: demoMode ? 'demo' : 'live',
            cached: true,
            category: symbols ? 'custom' : resolvedCategory,
            count: cachedStocks.length,
            timestamp: nowFn().toISOString()
          }
        };
      }
    }

    const now = nowFn();
    let rawQuotes = [];

    if (demoMode) {
      rawQuotes = requestedTickers
        .map((ticker) => DEMO_STOCKS[ticker])
        .filter(Boolean);
    } else {
      rawQuotes = await fetchLiveQuotes(requestedTickers);
    }

    const enriched = rawQuotes.map((quote) => enrichQuote(quote, now));

    if (enriched.length === 0) {
      throw new ApiError(
        404,
        `No stock quotes found for: ${requestedTickers.join(', ')}`,
        'STOCKS_NOT_FOUND'
      );
    }

    if (useCache) {
      cache.set(cacheKey, enriched);
    }

    return {
      stocks: enriched,
      meta: {
        mode: demoMode ? 'demo' : 'live',
        cached: false,
        category: symbols ? 'custom' : resolvedCategory,
        count: enriched.length,
        timestamp: now.toISOString()
      }
    };
  }

  async function searchStocks(query) {
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      return { results: [], query: '' };
    }

    const upper = trimmed.toUpperCase();
    const now = nowFn();

    const localMatches = Object.values(DEMO_STOCKS)
      .filter(
        (stock) =>
          stock.ticker.includes(upper) ||
          stock.name.toUpperCase().includes(upper) ||
          stock.sector.toUpperCase().includes(upper)
      )
      .slice(0, 8)
      .map((stock) => enrichQuote(stock, now));

    if (localMatches.length > 0 || demoMode) {
      return { results: localMatches, query: trimmed, mode: demoMode ? 'demo' : 'live' };
    }

    // In live mode, fall back to direct ticker lookup if not in local catalog
    const tickers = normalizeTickers(upper);
    if (tickers.length === 0) {
      return { results: [], query: trimmed, mode: 'live' };
    }

    try {
      const liveQuotes = await fetchLiveQuotes(tickers);
      return {
        results: liveQuotes.map((q) => enrichQuote(q, now)),
        query: trimmed,
        mode: 'live'
      };
    } catch {
      return { results: [], query: trimmed, mode: 'live' };
    }
  }

  async function getIntraday(rawTicker, range = '1D') {
    const tickers = normalizeTickers(rawTicker);
    if (tickers.length !== 1) {
      throw new ApiError(400, 'Invalid stock ticker symbol.', 'INVALID_TICKER');
    }

    const ticker = tickers[0];
    const validRange = ['1D', '1W', '1M'].includes(range) ? range : '1D';
    const cacheKey = `intraday:${ticker}:${validRange}`;

    const cached = cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const now = nowFn();
    let quote = DEMO_STOCKS[ticker] ? enrichQuote(DEMO_STOCKS[ticker], now) : null;
    let series = null;

    if (!demoMode) {
      try {
        const interval = validRange === '1D' ? '15min' : 'hour';
        const outputsize = validRange === '1D' ? 24 : 30;
        const url = `${BASE_INTRADAY_URL}?symbols=${encodeURIComponent(ticker)}&interval=${interval}&outputsize=${outputsize}&api_token=${encodeURIComponent(apiKey)}`;
        const response = await fetchFn(url, {
          signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
        });

        if (response.ok) {
          const payload = await response.json();
          if (Array.isArray(payload.data) && payload.data.length > 0) {
            series = payload.data
              .slice()
              .reverse()
              .map((point) => ({
                datetime: point.date || point.datetime,
                open: Number(point.data?.open ?? point.open ?? 0),
                high: Number(point.data?.high ?? point.high ?? 0),
                low: Number(point.data?.low ?? point.low ?? 0),
                close: Number(point.data?.close ?? point.close ?? 0),
                volume: Number(point.data?.volume ?? point.volume ?? 0)
              }));
          }
        }
      } catch {
        // Fall through to deterministic fallback if quote exists
      }

      if (!quote) {
        const liveResult = await getQuotes({ symbols: ticker });
        quote = liveResult.stocks[0];
      }
    }

    if (!quote) {
      throw new ApiError(404, `Ticker "${ticker}" not found.`, 'TICKER_NOT_FOUND');
    }

    if (!series) {
      series = generateDeterministicSeries(
        ticker,
        quote.price,
        quote.previous_close_price,
        validRange,
        now
      );
    }

    const result = {
      ticker,
      range: validRange,
      mode: demoMode ? 'demo' : 'live',
      cached: false,
      quote,
      series
    };

    cache.set(cacheKey, result);
    return result;
  }

  function clearCache() {
    const clearedEntries = cache.clear();
    return { cleared: true, clearedEntries };
  }

  function getCacheStats() {
    return cache.stats();
  }

  return {
    isDemoMode: demoMode,
    getSectors,
    getQuotes,
    searchStocks,
    getIntraday,
    clearCache,
    getCacheStats
  };
}
