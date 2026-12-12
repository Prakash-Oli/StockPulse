/**
 * Lightweight in-memory TTL cache with hit/miss telemetry.
 */
export class TTLCache {
  /**
   * @param {number} [ttlMs=300000] Default time-to-live in milliseconds
   * @param {() => number} [nowFn=Date.now] Clock function for deterministic testing
   */
  constructor(ttlMs = 300_000, nowFn = Date.now) {
    this.ttlMs = ttlMs;
    this.nowFn = nowFn;
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Retrieve a non-expired value from cache.
   * @param {string} key
   * @returns {unknown | null}
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return null;
    }

    if (this.nowFn() >= entry.expiresAt) {
      this.store.delete(key);
      this.misses += 1;
      return null;
    }

    this.hits += 1;
    return entry.value;
  }

  /**
   * Store a value in cache with default or custom TTL.
   * @param {string} key
   * @param {unknown} value
   * @param {number} [customTtlMs]
   */
  set(key, value, customTtlMs = this.ttlMs) {
    if (customTtlMs <= 0) return;
    this.store.set(key, {
      value,
      expiresAt: this.nowFn() + customTtlMs
    });
  }

  /**
   * Remove expired entries and return current active count.
   * @returns {number}
   */
  prune() {
    const now = this.nowFn();
    for (const [key, entry] of this.store.entries()) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
      }
    }
    return this.store.size;
  }

  /**
   * Clear all cached entries and return number of entries cleared.
   * @returns {number}
   */
  clear() {
    const previousSize = this.store.size;
    this.store.clear();
    return previousSize;
  }

  /**
   * Return cache operational statistics.
   */
  stats() {
    this.prune();
    return {
      size: this.store.size,
      hits: this.hits,
      misses: this.misses,
      ttlMs: this.ttlMs
    };
  }
}
