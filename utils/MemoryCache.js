/**
 * Simple in-memory cache with TTL support
 */
class MemoryCache {
  /**
   * @param {number} defaultTtlMs - default time to live in milliseconds
   */
  constructor(defaultTtlMs = 5 * 60 * 1000) {
    this.defaultTtl = defaultTtlMs;
    this.store = new Map();
  }

  /**
   * Get value from cache
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }

    if (entry.expireAt < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * Set value
   * @param {string} key
   * @param {*} value
   * @param {number} ttlMs optional ttl override
   */
  set(key, value, ttlMs = this.defaultTtl) {
    this.store.set(key, {
      value,
      expireAt: Date.now() + ttlMs
    });
  }

  /**
   * Delete a cache entry
   * @param {string} key
   */
  delete(key) {
    this.store.delete(key);
  }

  /**
   * Clear entire cache
   */
  clear() {
    this.store.clear();
  }
}

module.exports = MemoryCache;























