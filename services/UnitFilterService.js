const CONSTANTS = require('../config/constants');
const ADVANCED_FILTER_KEYWORDS = require('../config/advancedFilters');

/**
 * UnitFilterService - Business Logic for Filtering Units
 * Single Responsibility: Xử lý tất cả logic filter units
 * DRY: Tái sử dụng logic filter thay vì lặp lại trong nhiều routes
 */
class UnitFilterService {
  /**
   * Extract base name from unit name (remove [variant] part)
   * @param {string} unitName - Full unit name
   * @returns {string} Base name
   */
  extractBaseName(unitName) {
    return unitName.split('［')[0].trim();
  }

  /**
   * Filter units based on criteria
   * @param {Array} units - Array of units to filter
   * @param {Object} filterParams - Filter parameters
   * @param {string} filterParams.name - Name filter (partial match)
   * @param {string} filterParams.attr - Attribute filter
   * @param {string} filterParams.rarity - Rarity filter (SSR/SR/all)
   * @param {string} filterParams.cv - CV filter
   * @returns {Array} Filtered units
   */
  filterUnits(units, filterParams = {}) {
    const {
      name: nameFilter = '',
      attr: attrFilter = CONSTANTS.FILTER.ALL,
      rarity: rarityFilter = CONSTANTS.FILTER.ALL,
      cv: cvFilter = CONSTANTS.FILTER.ALL,
      tags: tagsFilter = []
    } = filterParams;

    // No filters applied
    if (
      !nameFilter &&
      attrFilter === CONSTANTS.FILTER.ALL &&
      rarityFilter === CONSTANTS.FILTER.ALL &&
      cvFilter === CONSTANTS.FILTER.ALL &&
      (!tagsFilter || tagsFilter.length === 0)
    ) {
      return units;
    }

    const normalizedNameFilter = nameFilter.toLowerCase().trim();
    const normalizedCvFilter = cvFilter.toLowerCase();

    const filtered = units.filter(unit => {
      // Name filter
      const baseName = this.extractBaseName(unit.name).toLowerCase();
      const matchesName = !normalizedNameFilter || baseName.includes(normalizedNameFilter);

      // Attribute filter
      const matchesAttr = attrFilter === CONSTANTS.FILTER.ALL || unit.attribute === attrFilter;

      // Rarity filter
      const matchesRarity = rarityFilter === CONSTANTS.FILTER.ALL || 
        (rarityFilter === CONSTANTS.FILTER.RARITY_SSR ? unit.isSsr : !unit.isSsr);

      // CV filter
      const matchesCv = cvFilter === CONSTANTS.FILTER.ALL || 
        unit.cv.toLowerCase() === normalizedCvFilter;

      return matchesName && matchesAttr && matchesRarity && matchesCv;
    });

    return this.filterByTags(filtered, tagsFilter);
  }

  filterByTags(units, tags = []) {
    if (!tags || tags.length === 0) {
      return units;
    }

    const normalizedTags = tags
      .map(tag => tag && tag.trim())
      .filter(Boolean);

    if (normalizedTags.length === 0) {
      return units;
    }

    return units.filter(unit => {
      const abilityText = this.buildAbilityText(unit);
      if (!abilityText) {
        return false;
      }

      return normalizedTags.some(tag => {
        const keywords = ADVANCED_FILTER_KEYWORDS[tag] || [tag];
        return keywords.some(keyword => abilityText.includes(keyword.toLowerCase()));
      });
    });
  }

  buildAbilityText(unit) {
    const fields = [
      unit.skill,
      unit.abi1,
      unit.abi2,
      unit.spAbi,
      unit.awkn1,
      unit.awkn2,
      unit.awkn3
    ];

    return fields
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }

  /**
   * Extract unique filter values from units
   * @param {Array} units - Array of units
   * @returns {Object} Object with baseNames and cvs arrays
   */
  extractFilterValues(units) {
    const baseNames = new Set();
    const cvs = new Set();

    units.forEach(unit => {
      baseNames.add(this.extractBaseName(unit.name));
      if (unit.cv) {
        cvs.add(unit.cv);
      }
    });

    return {
      baseNames: Array.from(baseNames).sort(),
      cvs: Array.from(cvs).sort()
    };
  }

  /**
   * Filter units owned by user
   * @param {Array} units - All units
   * @param {Object} user - User object with ownedUnitNames
   * @returns {Array} Units owned by user
   */
  filterOwnedUnits(units, user) {
    const ownedUnitNames = user?.ownedUnitNames || [];
    return units.filter(unit => ownedUnitNames.includes(unit.name));
  }

  /**
   * Filter units NOT owned by user
   * @param {Array} units - All units
   * @param {Object} user - User object with ownedUnitNames
   * @returns {Array} Units not owned by user
   */
  filterUnownedUnits(units, user) {
    const ownedUnitNames = user?.ownedUnitNames || [];
    return units.filter(unit => !ownedUnitNames.includes(unit.name));
  }

  /**
   * Parse filter parameters from request query
   * @param {Object} query - Express request query object
   * @returns {Object} Normalized filter parameters
   */
  parseFilterParams(query) {
    const sort = ['hp', 'atk', 'def', 'name'].includes(query.sort) ? query.sort : 'name';
    const order = query.order === 'desc' ? 'desc' : 'asc';
    let tags = [];
    if (Array.isArray(query.tags)) {
      tags = query.tags;
    } else if (query.tags) {
      tags = [query.tags];
    }

    return {
      name: query.name || '',
      attr: query.attr || CONSTANTS.FILTER.ALL,
      rarity: query.rarity || CONSTANTS.FILTER.ALL,
      cv: query.cv || CONSTANTS.FILTER.ALL,
      sort,
      order,
      tags: tags
        .map(tag => (typeof tag === 'string' ? tag.trim() : ''))
        .filter(Boolean)
    };
  }
}

module.exports = UnitFilterService;




