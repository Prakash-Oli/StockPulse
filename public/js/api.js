/**
 * Frontend REST client communicating exclusively with our Node.js backend.
 */
async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Accept': 'application/json', ...options.headers },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `Request failed with HTTP ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export function fetchSectors() {
  return requestJson('/api/sectors');
}

export function fetchQuotes({ category = 'popular', symbols = '', refresh = false } = {}) {
  const params = new URLSearchParams();
  if (symbols) {
    params.set('symbols', symbols);
  } else {
    params.set('category', category);
  }
  if (refresh) {
    params.set('refresh', 'true');
  }
  return requestJson(`/api/stocks?${params.toString()}`);
}

export function searchStocksApi(query) {
  const params = new URLSearchParams({ q: query });
  return requestJson(`/api/stocks/search?${params.toString()}`);
}

export function fetchIntradaySeries(ticker, range = '1D') {
  const params = new URLSearchParams({ range });
  return requestJson(`/api/stocks/${encodeURIComponent(ticker)}/intraday?${params.toString()}`);
}

export function clearServerCache() {
  return requestJson('/api/cache/clear', { method: 'POST' });
}
