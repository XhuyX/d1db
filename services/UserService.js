const UserRepository = require('../repositories/MongoUserRepository');
const CONSTANTS = require('../config/constants');

/**
 * UserService - Business Logic for User Management
 * Single Responsibility: Handle user-related business logic
 */
class UserService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  /**
   * Add unit to user's owned units
   * @param {Object} user - User object
   * @param {string} unitName - Unit name to add
   * @returns {Promise<Object>} Updated user object
   */
  async addUnit(user, unitName) {
    if (!user.ownedUnitNames) {
      user.ownedUnitNames = [];
    }
    if (!user.ownedUnitNames.includes(unitName)) {
      user.ownedUnitNames.push(unitName);
      const updatedUser = await this.userRepository.update(user);
      return updatedUser || user;
    }
    return user;
  }

  /**
   * Remove unit from user's owned units
   * @param {Object} user - User object
   * @param {string} unitName - Unit name to remove
   * @returns {Promise<Object>} Updated user object
   */
  async removeUnit(user, unitName) {
    if (user.ownedUnitNames) {
      const index = user.ownedUnitNames.indexOf(unitName);
      if (index > -1) {
        user.ownedUnitNames.splice(index, 1);
        const updatedUser = await this.userRepository.update(user);
        return updatedUser || user;
      }
    }
    return user;
  }

  /**
   * Get user's deck
   * @param {string} username
   * @returns {Promise<Object>} Deck object
   */
  async getDeck(username) {
    const user = await this.userRepository.findByUsername(username);
    if (user?.deck) {
      return user.deck;
    }
    
    // Return default deck structure
    return this.createDefaultDeck();
  }

  /**
   * Create default deck structure
   * @returns {Object} Default deck object
   */
  createDefaultDeck() {
    const { SLOTS, EQUIPMENT_PER_UNIT, DEFAULT_UNIT, DEFAULT_EQUIPMENT } = CONSTANTS.DECK;
    
    const createEmptyArray = (length, defaultValue) => Array(length).fill(defaultValue);
    const createEquipmentArray = () => 
      createEmptyArray(SLOTS, createEmptyArray(EQUIPMENT_PER_UNIT, DEFAULT_EQUIPMENT));

    return {
      mainUnits: createEmptyArray(SLOTS, DEFAULT_UNIT),
      supportUnits: createEmptyArray(SLOTS, DEFAULT_UNIT),
      mainEquipment: createEquipmentArray(),
      supportEquipment: createEquipmentArray()
    };
  }

  /**
   * Save user's deck
   * @param {string} username
   * @param {Object} deck - Deck object
   * @returns {Promise<boolean>} Success status
   */
  async saveDeck(username, deck) {
    const user = await this.userRepository.findByUsername(username);
    if (!user) {
      return false;
    }

    user.deck = deck;
    const updatedUser = await this.userRepository.update(user);
    return updatedUser !== null;
  }
}

module.exports = UserService;

