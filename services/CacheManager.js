const MemoryCache = require('../utils/MemoryCache');

/**
 * CacheManager - Centralized cache management service
 * Single Responsibility: Quản lý cache tập trung cho toàn bộ ứng dụng
 * Dependency Inversion: Sử dụng abstraction (MemoryCache) thay vì implementation cụ thể
 */
class CacheManager {
  constructor(defaultTtl = 5 * 60 * 1000) {
    this.cache = new MemoryCache(defaultTtl);
    this.keys = {
      ALL_UNITS: 'all_units',
      ALL_EQUIPMENT: 'all_equipment',
      UNIT_FILTER_VALUES: 'unit_filter_values',
      UNIT_BY_NAME: (name) => `unit:${name}`,
      EQUIPMENT_BY_NAME: (name) => `equipment:${name}`,
      UNITS_BY_NAMES: (names) => `units:${this.hashNames(names)}`
    };
  }

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {*} Cached value or null
   */
  get(key) {
    return this.cache.get(key);
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds
   */
  set(key, value, ttl = null) {
    this.cache.set(key, value, ttl);
  }

  /**
   * Delete value from cache
   * @param {string} key - Cache key
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Invalidate all unit-related cache
   */
  invalidateUnits() {
    this.delete(this.keys.ALL_UNITS);
    this.delete(this.keys.UNIT_FILTER_VALUES);
    // Invalidate individual unit caches would require tracking all keys
    // For simplicity, we'll just clear filter values
  }

  /**
   * Invalidate all equipment-related cache
   */
  invalidateEquipment() {
    this.delete(this.keys.ALL_EQUIPMENT);
  }

  /**
   * Get cache key for unit by name
   * @param {string} name - Unit name
   * @returns {string} Cache key
   */
  getUnitKey(name) {
    return this.keys.UNIT_BY_NAME(name);
  }

  /**
   * Get cache key for equipment by name
   * @param {string} name - Equipment name
   * @returns {string} Cache key
   */
  getEquipmentKey(name) {
    return this.keys.EQUIPMENT_BY_NAME(name);
  }

  /**
   * Get cache key for units by names
   * @param {Array<string>} names - Array of unit names
   * @returns {string} Cache key
   */
  getUnitsByNamesKey(names) {
    return this.keys.UNITS_BY_NAMES(names);
  }

  /**
   * Hash array of names for cache key
   * @param {Array<string>} names - Array of names
   * @returns {string} Hashed string
   */
  hashNames(names) {
    const sorted = [...names].sort().join(',');
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < sorted.length; i++) {
      const char = sorted.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

module.exports = CacheManager;

