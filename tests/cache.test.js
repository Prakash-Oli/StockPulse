import test from 'node:test';
import assert from 'node:assert/strict';
import { TTLCache } from '../server/services/cache.js';

test('TTLCache stores and retrieves non-expired entries', () => {
  let now = 1_000;
  const cache = new TTLCache(5_000, () => now);

  cache.set('quotes:AAPL', [{ ticker: 'AAPL', price: 228.45 }]);
  assert.deepEqual(cache.get('quotes:AAPL'), [{ ticker: 'AAPL', price: 228.45 }]);

  now = 5_999;
  assert.ok(cache.get('quotes:AAPL') !== null);

  now = 6_000;
  assert.equal(cache.get('quotes:AAPL'), null);
});

test('TTLCache tracks hits, misses, and clear count', () => {
  const cache = new TTLCache(10_000);
  assert.equal(cache.get('missing'), null);

  cache.set('k1', 'v1');
  cache.set('k2', 'v2');
  assert.equal(cache.get('k1'), 'v1');

  const stats = cache.stats();
  assert.equal(stats.size, 2);
  assert.equal(stats.hits, 1);
  assert.equal(stats.misses, 1);

  const cleared = cache.clear();
  assert.equal(cleared, 2);
  assert.equal(cache.stats().size, 0);
});
