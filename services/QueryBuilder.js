const CONSTANTS = require('../config/constants');
const ADVANCED_FILTER_KEYWORDS = require('../config/advancedFilters');

/**
 * QueryBuilder - Service for building MongoDB queries
 * Single Responsibility: Xây dựng MongoDB queries một cách tối ưu
 * Open/Closed Principle: Có thể mở rộng mà không cần sửa code hiện tại
 */
class QueryBuilder {
  constructor() {
    this.ABILITY_FIELDS = ['skill', 'abi1', 'abi2', 'spAbi', 'awkn1', 'awkn2', 'awkn3'];
  }

  /**
   * Build MongoDB query from filter parameters
   * @param {Object} filterParams - Filter parameters
   * @param {Array} baseConditions - Base conditions to include
   * @returns {Object} MongoDB query object
   */
  buildQuery(filterParams = {}, baseConditions = []) {
    const conditions = [...baseConditions];

    // Name filter
    if (filterParams.name) {
      const normalized = filterParams.name.trim();
      if (normalized) {
        conditions.push({
          name: { $regex: new RegExp(this.escapeRegex(normalized), 'i') }
        });
      }
    }

    // Attribute filter
    if (filterParams.attr && filterParams.attr !== CONSTANTS.FILTER.ALL) {
      conditions.push({ attribute: filterParams.attr });
    }

    // Rarity filter
    if (filterParams.rarity && filterParams.rarity !== CONSTANTS.FILTER.ALL) {
      conditions.push({ 
        isSsr: filterParams.rarity === CONSTANTS.FILTER.RARITY_SSR 
      });
    }

    // CV filter
    if (filterParams.cv && filterParams.cv !== CONSTANTS.FILTER.ALL) {
      conditions.push({ cv: filterParams.cv });
    }

    // Tags filter (ability search)
    if (filterParams.tags && Array.isArray(filterParams.tags) && filterParams.tags.length > 0) {
      const tagConditions = this.buildTagConditions(filterParams.tags);
      if (tagConditions.length > 0) {
        conditions.push({ $or: tagConditions });
      }
    }

    return this.combineConditions(conditions);
  }

  /**
   * Build tag/ability conditions for MongoDB query
   * @param {Array<string>} tags - Array of tag names
   * @returns {Array<Object>} Array of condition objects
   */
  buildTagConditions(tags) {
    const conditions = [];

    tags.forEach(tag => {
      const trimmed = typeof tag === 'string' ? tag.trim() : '';
      if (!trimmed) return;

      const keywords = ADVANCED_FILTER_KEYWORDS[trimmed] || [trimmed];
      keywords.forEach(keyword => {
        const regex = new RegExp(this.escapeRegex(keyword), 'i');
        this.ABILITY_FIELDS.forEach(field => {
          conditions.push({
            [field]: { $regex: regex }
          });
        });
      });
    });

    return conditions;
  }

  /**
   * Combine conditions into MongoDB query
   * @param {Array<Object>} conditions - Array of condition objects
   * @returns {Object} MongoDB query object
   */
  combineConditions(conditions) {
    if (conditions.length === 0) {
      return {};
    }

    if (conditions.length === 1) {
      return conditions[0];
    }

    return { $and: conditions };
  }

  /**
   * Build sort option for MongoDB query
   * @param {string} sortField - Field to sort by
   * @param {string} sortOrder - Sort order ('asc' or 'desc')
   * @param {Object} fieldMapping - Mapping of sort fields to database fields
   * @param {Object} defaultSort - Default sort option
   * @returns {Object} MongoDB sort object
   */
  buildSort(sortField, sortOrder = 'desc', fieldMapping = {}, defaultSort = { name: 1 }) {
    if (!sortField || !fieldMapping[sortField]) {
      return defaultSort;
    }

    const order = sortOrder === 'asc' ? 1 : -1;
    const fieldName = fieldMapping[sortField];

    if (fieldName === 'name') {
      return { name: order };
    }

    return {
      [fieldName]: order,
      ...defaultSort
    };
  }

  /**
   * Build name-based query conditions
   * @param {Array<string>} names - Array of names
   * @param {boolean} include - If true, use $in, else use $nin
   * @returns {Object} MongoDB query condition
   */
  buildNameCondition(names, include = true) {
    if (!names || names.length === 0) {
      return include ? { name: { $in: [] } } : {};
    }

    return {
      name: include ? { $in: names } : { $nin: names }
    };
  }

  /**
   * Escape special regex characters
   * @param {string} str - String to escape
   * @returns {string} Escaped string
   */
  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Build projection for MongoDB query (select only needed fields)
   * @param {Array<string>} fields - Fields to include
   * @returns {Object} MongoDB projection object
   */
  buildProjection(fields = []) {
    if (fields.length === 0) {
      return {}; // Return all fields
    }

    const projection = {};
    fields.forEach(field => {
      projection[field] = 1;
    });
    return projection;
  }
}

module.exports = QueryBuilder;

