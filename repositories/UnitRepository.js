const fs = require('fs');
const path = require('path');

const UNITS_JSON = path.join(__dirname, '../data/cache/output.json');

/**
 * UnitRepository - Data Access Layer for Units
 * Single Responsibility: Handle all unit data access operations
 */
class UnitRepository {
  /**
   * Load all units from JSON file
   * @returns {Array} Array of unit objects
   */
  loadAll() {
    try {
      if (fs.existsSync(UNITS_JSON)) {
        const data = fs.readFileSync(UNITS_JSON, 'utf8');
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error loading units:', error);
      return [];
    }
  }

  /**
   * Find unit by name
   * @param {string} name - Unit name
   * @returns {Object|null} Unit object or null
   */
  findByName(name) {
    const units = this.loadAll();
    return units.find(u => u.name === name) || null;
  }

  /**
   * Find units by names
   * @param {Array<string>} names - Array of unit names
   * @returns {Array} Array of unit objects
   */
  findByNames(names) {
    const units = this.loadAll();
    return units.filter(u => names.includes(u.name));
  }
}

module.exports = UnitRepository;

