import test from 'node:test';
import assert from 'node:assert/strict';
import { TTLCache } from '../server/services/cache.js';
import {
  calculateChangePercent,
  createStockService,
  normalizeTickers
} from '../server/services/stockService.js';

test('normalizeTickers deduplicates, uppercases, and filters invalid symbols', () => {
  assert.deepEqual(
    normalizeTickers('aapl, msft  AAPL, invalid!sym, tsla'),
    ['AAPL', 'MSFT', 'TSLA']
  );
});

test('calculateChangePercent guards against zero and invalid inputs', () => {
  assert.equal(calculateChangePercent(5, 100), 5);
  assert.equal(calculateChangePercent(-2.5, 50), -5);
  assert.equal(calculateChangePercent(2, 0), null);
  assert.equal(calculateChangePercent(undefined, 100), null);
});

test('createStockService returns enriched demo quotes with caching', async () => {
  const service = createStockService({
    apiKey: 'demo-key-here',
    cache: new TTLCache(60_000)
  });

  assert.equal(service.isDemoMode, true);

  const first = await service.getQuotes({ category: 'Technology' });
  assert.equal(first.meta.mode, 'demo');
  assert.equal(first.meta.cached, false);
  assert.ok(first.stocks.length >= 4);
  assert.ok(Array.isArray(first.stocks[0].sparkline));
  assert.equal(first.stocks[0].sparkline.length, 16);

  const second = await service.getQuotes({ category: 'Technology' });
  assert.equal(second.meta.cached, true);
});

test('createStockService flags high-volatility stocks (>= 5%)', async () => {
  const service = createStockService({ apiKey: 'demo-key-here' });
  const result = await service.getQuotes({ symbols: 'NVDA,AAPL' });

  const nvda = result.stocks.find((s) => s.ticker === 'NVDA');
  const aapl = result.stocks.find((s) => s.ticker === 'AAPL');

  assert.equal(nvda.is_high_volatility, true);
  assert.equal(aapl.is_high_volatility, false);
});

test('createStockService supports live API fetch when valid API key is supplied', async () => {
  let calledUrl = '';
  const mockFetch = async (url) => {
    calledUrl = url;
    return {
      ok: true,
      async json() {
        return {
          data: [
            {
              ticker: 'SNOW',
              name: 'Snowflake Inc.',
              price: 165.0,
              day_change: 15.0,
              previous_close_price: 150.0,
              day_high: 167.0,
              day_low: 152.0,
              volume: 9200000
            }
          ]
        };
      }
    };
  };

  const service = createStockService({
    apiKey: 'live-api-token-123456',
    fetchFn: mockFetch
  });

  assert.equal(service.isDemoMode, false);
  const result = await service.getQuotes({ symbols: 'SNOW' });
  assert.ok(calledUrl.includes('symbols=SNOW'));
  assert.ok(calledUrl.includes('api_token=live-api-token-123456'));
  assert.equal(result.meta.mode, 'live');
  assert.equal(result.stocks[0].change_percent, 10);
  assert.equal(result.stocks[0].is_high_volatility, true);
});

test('createStockService searchStocks finds matches by company name and ticker', async () => {
  const service = createStockService({ apiKey: 'demo-key-here' });
  const result = await service.searchStocks('Rocket Lab');
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].ticker, 'RKLB');
});

test('createStockService getIntraday generates 1D/1W/1M series', async () => {
  const service = createStockService({ apiKey: 'demo-key-here' });
  const res = await service.getIntraday('AAPL', '1W');
  assert.equal(res.ticker, 'AAPL');
  assert.equal(res.range, '1W');
  assert.equal(res.series.length, 28);
});
