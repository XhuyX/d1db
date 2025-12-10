const Equipment = require('../models/mongoose/EquipmentSchema');
const CacheManager = require('../services/CacheManager');

/**
 * MongoDB Equipment Repository using Mongoose
 * Data Access Layer for Equipment using MongoDB
 * Single Responsibility: Chỉ xử lý data access cho Equipment
 * Dependency Inversion: Sử dụng CacheManager thay vì implementation cụ thể
 */
class MongoEquipmentRepository {
  constructor(cacheManager = null) {
    this.cacheManager = cacheManager || new CacheManager(5 * 60 * 1000);
    this.ALL_EQUIPMENT_CACHE_KEY = this.cacheManager.keys.ALL_EQUIPMENT;
  }

  /**
   * Load all equipments from MongoDB
   * Optimized with caching and lean queries
   * @returns {Promise<Array>} Array of equipment objects
   */
  async loadAll() {
    try {
      const cached = this.cacheManager.get(this.ALL_EQUIPMENT_CACHE_KEY);
      if (cached) {
        return cached;
      }
      // Use lean() for better performance
      const equipments = await Equipment.find({}).lean();
      this.cacheManager.set(this.ALL_EQUIPMENT_CACHE_KEY, equipments);
      return equipments;
    } catch (error) {
      console.error('Error loading equipments from MongoDB:', error);
      return [];
    }
  }

  /**
   * Find equipment by name
   * Optimized with caching and index usage
   * @param {string} name - Equipment name
   * @returns {Promise<Object|null>} Equipment object or null
   */
  async findByName(name) {
    try {
      const cacheKey = this.cacheManager.getEquipmentKey(name);
      const cached = this.cacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Use index on name field for fast lookup
      const equipment = await Equipment.findOne({ name }).lean();
      if (equipment) {
        this.cacheManager.set(cacheKey, equipment, 10 * 60 * 1000); // Cache for 10 minutes
      }
      return equipment;
    } catch (error) {
      console.error('Error finding equipment:', error);
      return null;
    }
  }

  /**
   * Find equipments by names
   * Optimized with $in query and index usage
   * @param {Array<string>} names - Array of equipment names
   * @returns {Promise<Array>} Array of equipment objects
   */
  async findByNames(names) {
    try {
      if (!names || names.length === 0) {
        return [];
      }

      // Use $in with index for efficient query
      const equipments = await Equipment.find({ name: { $in: names } }).lean();
      return equipments;
    } catch (error) {
      console.error('Error finding equipments:', error);
      return [];
    }
  }

  /**
   * Save all equipments to MongoDB
   * Optimized with bulk operations
   * @param {Array} equipments - Array of equipment objects
   * @returns {Promise<boolean>} Success status
   */
  async saveAll(equipments) {
    try {
      await Equipment.deleteMany({});
      if (equipments.length > 0) {
        // Use ordered: false for better performance
        await Equipment.insertMany(equipments, { ordered: false });
      }
      // Invalidate cache
      this.cacheManager.invalidateEquipment();
      return true;
    } catch (error) {
      console.error('Error saving equipments:', error);
      return false;
    }
  }

  /**
   * Load equipment by names and return as map for quick lookups
   * @param {Array<string>} names
   * @returns {Promise<Map<string, Object>>}
   */
  async findByNamesMap(names) {
    const equipments = await this.findByNames(names);
    const map = new Map();
    equipments.forEach(eq => map.set(eq.name, eq));
    return map;
  }
}

module.exports = MongoEquipmentRepository;

