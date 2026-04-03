/**
 * BaseRepository - Abstract base class for repositories
 * Dependency Inversion Principle (DIP): Define interface that concrete repositories implement
 * 
 * This is an abstract interface that all repositories should follow
 * Note: JavaScript doesn't have true abstract classes, but this serves as a contract
 */
class BaseRepository {
  /**
   * Load all entities
   * @returns {Array|Promise<Array>} Array of entities
   * @abstract
   */
  loadAll() {
    throw new Error('loadAll() must be implemented by subclass');
  }

  /**
   * Find entity by name
   * @param {string} name - Entity name
   * @returns {Object|null|Promise<Object|null>} Entity object or null
   * @abstract
   */
  findByName(name) {
    throw new Error('findByName() must be implemented by subclass');
  }

  /**
   * Find entities by names
   * @param {Array<string>} names - Array of entity names
   * @returns {Array|Promise<Array>} Array of entity objects
   * @abstract
   */
  findByNames(names) {
    throw new Error('findByNames() must be implemented by subclass');
  }
}

module.exports = BaseRepository;


























