/**
 * User Model
 * Represents a user in the system
 */
class User {
  constructor(username = '', password = '', ownedUnitNames = []) {
    this.username = username;
    this.password = password; // Note: Should use bcrypt in production
    this.ownedUnitNames = ownedUnitNames || [];
  }

  /**
   * Add a unit to user's owned units
   * @param {string} unitName 
   */
  addUnit(unitName) {
    if (!this.ownedUnitNames.includes(unitName)) {
      this.ownedUnitNames.push(unitName);
    }
  }

  /**
   * Remove a unit from user's owned units
   * @param {string} unitName 
   */
  removeUnit(unitName) {
    const index = this.ownedUnitNames.indexOf(unitName);
    if (index > -1) {
      this.ownedUnitNames.splice(index, 1);
    }
  }

  /**
   * Check if user owns a specific unit
   * @param {string} unitName 
   * @returns {boolean}
   */
  hasUnit(unitName) {
    return this.ownedUnitNames.includes(unitName);
  }
}

module.exports = User;

