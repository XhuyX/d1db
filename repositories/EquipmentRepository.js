const fs = require('fs');
const path = require('path');

const EQUIPMENT_JSON = path.join(__dirname, '../data/cache/output_equipments.json');

/**
 * EquipmentRepository - Data Access Layer for Equipment
 * Single Responsibility: Handle all equipment data access operations
 */
class EquipmentRepository {
  /**
   * Load all equipment from JSON file
   * @returns {Array} Array of equipment objects
   */
  loadAll() {
    try {
      if (fs.existsSync(EQUIPMENT_JSON)) {
        const data = fs.readFileSync(EQUIPMENT_JSON, 'utf8');
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error loading equipment:', error);
      return [];
    }
  }

  /**
   * Find equipment by name
   * @param {string} name - Equipment name
   * @returns {Object|null} Equipment object or null
   */
  findByName(name) {
    const equipment = this.loadAll();
    return equipment.find(eq => eq.name === name) || null;
  }

  /**
   * Find equipment by names
   * @param {Array<string>} names - Array of equipment names
   * @returns {Array} Array of equipment objects
   */
  findByNames(names) {
    const equipment = this.loadAll();
    return equipment.filter(eq => names.includes(eq.name));
  }
}

module.exports = EquipmentRepository;

