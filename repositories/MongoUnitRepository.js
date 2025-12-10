const Unit = require('../models/mongoose/UnitSchema');
const CacheManager = require('../services/CacheManager');
const QueryBuilder = require('../services/QueryBuilder');
const CONSTANTS = require('../config/constants');

const DEFAULT_SORT = { name: 1 };
const SORTABLE_FIELDS = {
  hp: 'maxHp',
  atk: 'maxAtk',
  def: 'maxDef',
  name: 'name'
};

/**
 * MongoDB Unit Repository using Mongoose
 * Data Access Layer for Units using MongoDB
 * Single Responsibility: Chỉ xử lý data access cho Units
 * Dependency Inversion: Sử dụng CacheManager và QueryBuilder thay vì implementation cụ thể
 */
class MongoUnitRepository {
  constructor(cacheManager = null, queryBuilder = null) {
    this.cacheManager = cacheManager || new CacheManager(5 * 60 * 1000);
    this.queryBuilder = queryBuilder || new QueryBuilder();
    this.ALL_UNITS_CACHE_KEY = this.cacheManager.keys.ALL_UNITS;
    this.FILTER_VALUES_CACHE_KEY = this.cacheManager.keys.UNIT_FILTER_VALUES;
  }

  /**
   * Build Mongo query from filter params
   * @param {Object} filterParams
   * @param {Array} baseConditions
   * @returns {Object}
   */
  buildQuery(filterParams = {}, baseConditions = []) {
    return this.queryBuilder.buildQuery(filterParams, baseConditions);
  }

  /**
   * Build sort option
   */
  buildSort(sortField, sortOrder = 'desc') {
    return this.queryBuilder.buildSort(sortField, sortOrder, SORTABLE_FIELDS, DEFAULT_SORT);
  }

  /**
   * Execute query with optional pagination
   * Optimized with MongoDB indexes and lean queries
   */
  async executeQuery(query, {
    page = CONSTANTS.PAGINATION.DEFAULT_PAGE,
    itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE,
    sortField,
    sortOrder = 'desc',
    paginate = true,
    projection = null
  } = {}) {
    const sortOption = this.buildSort(sortField, sortOrder);

    try {
      if (!paginate) {
        const queryObj = Unit.find(query).sort(sortOption).lean();
        if (projection) {
          queryObj.select(projection);
        }
        const items = await queryObj;
        return { items, total: items.length };
      }

      const currentPage = Math.max(1, parseInt(page) || CONSTANTS.PAGINATION.DEFAULT_PAGE);
      const limit = itemsPerPage || CONSTANTS.PAGINATION.ITEMS_PER_PAGE;
      const skip = (currentPage - 1) * limit;

      // Use Promise.all for parallel execution
      const [items, total] = await Promise.all([
        (() => {
          const queryObj = Unit.find(query).sort(sortOption).skip(skip).limit(limit).lean();
          if (projection) {
            queryObj.select(projection);
          }
          return queryObj;
        })(),
        Unit.countDocuments(query)
      ]);

      return { items, total };
    } catch (error) {
      console.error('Error executing unit query:', error);
      return { items: [], total: 0 };
    }
  }

  /**
   * Load all units from MongoDB
   * Optimized with caching and lean queries
   * @returns {Promise<Array>} Array of unit objects
   */
  async loadAll() {
    try {
      const cached = this.cacheManager.get(this.ALL_UNITS_CACHE_KEY);
      if (cached) {
        return cached;
      }
      // Use lean() for better performance, no need for full Mongoose documents
      const units = await Unit.find({}).lean();
      this.cacheManager.set(this.ALL_UNITS_CACHE_KEY, units);
      this.cacheManager.delete(this.FILTER_VALUES_CACHE_KEY);
      return units;
    } catch (error) {
      console.error('Error loading units from MongoDB:', error);
      return [];
    }
  }

  /**
   * Find unit by name
   * Optimized with caching and index usage
   * @param {string} name - Unit name
   * @returns {Promise<Object|null>} Unit object or null
   */
  async findByName(name) {
    try {
      const cacheKey = this.cacheManager.getUnitKey(name);
      const cached = this.cacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Use index on name field for fast lookup
      const unit = await Unit.findOne({ name }).lean();
      if (unit) {
        this.cacheManager.set(cacheKey, unit, 10 * 60 * 1000); // Cache for 10 minutes
      }
      return unit;
    } catch (error) {
      console.error('Error finding unit:', error);
      return null;
    }
  }

  /**
   * Find units by names
   * Optimized with $in query and index usage
   * @param {Array<string>} names - Array of unit names
   * @returns {Promise<Array>} Array of unit objects
   */
  async findByNames(names) {
    try {
      if (!names || names.length === 0) {
        return [];
      }

      // Check cache first
      const cacheKey = this.cacheManager.getUnitsByNamesKey(names);
      const cached = this.cacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Use $in with index for efficient query
      const units = await Unit.find({ name: { $in: names } }).lean();
      if (units.length > 0) {
        this.cacheManager.set(cacheKey, units, 10 * 60 * 1000); // Cache for 10 minutes
      }
      return units;
    } catch (error) {
      console.error('Error finding units:', error);
      return [];
    }
  }

  /**
   * Query all units with filters (optional pagination)
   */
  async queryUnits(filterParams, options = {}) {
    const query = this.buildQuery(filterParams);
    return this.executeQuery(query, {
      ...options,
      sortField: filterParams.sort,
      sortOrder: filterParams.order
    });
  }

  /**
   * Query owned units with filters
   * Optimized with $in query and index usage
   */
  async queryOwnedUnits(ownedUnitNames = [], filterParams = {}, options = {}) {
    if (!ownedUnitNames || ownedUnitNames.length === 0) {
      return { items: [], total: 0 };
    }

    // Use QueryBuilder for consistent query building
    const nameCondition = this.queryBuilder.buildNameCondition(ownedUnitNames, true);
    const query = this.buildQuery(filterParams, [nameCondition]);

    return this.executeQuery(query, {
      ...options,
      sortField: filterParams.sort,
      sortOrder: filterParams.order
    });
  }

  /**
   * Query unowned units with filters
   * Optimized with $nin query
   */
  async queryUnownedUnits(ownedUnitNames = [], filterParams = {}, options = {}) {
    const baseCondition = ownedUnitNames && ownedUnitNames.length > 0
      ? [this.queryBuilder.buildNameCondition(ownedUnitNames, false)]
      : [];

    const query = this.buildQuery(filterParams, baseCondition);
    return this.executeQuery(query, {
      ...options,
      sortField: filterParams.sort,
      sortOrder: filterParams.order
    });
  }

  /**
   * Get total units count
   * @returns {Promise<number>}
   */
  async countAll() {
    try {
      return await Unit.estimatedDocumentCount();
    } catch (error) {
      console.error('Error counting units:', error);
      return 0;
    }
  }

  /**
   * Get filter values (base names & cvs) with caching
   * Optimized with MongoDB aggregation for better performance
   * @returns {Promise<{baseNames: string[], cvs: string[]}>}
   */
  async getFilterValues() {
    const cached = this.cacheManager.get(this.FILTER_VALUES_CACHE_KEY);
    if (cached) {
      return cached;
    }

    try {
      // Use aggregation pipeline for better performance
      const [baseNamesResult, cvsResult] = await Promise.all([
        Unit.aggregate([
          { $project: { baseName: { $arrayElemAt: [{ $split: ['$name', '［'] }, 0] } } },
          { $group: { _id: null, baseNames: { $addToSet: '$baseName' } } }
        ]),
        Unit.distinct('cv')
      ]);

      const baseNames = baseNamesResult[0]?.baseNames || [];
      const cvs = cvsResult || [];

      const filterValues = {
        baseNames: baseNames.filter(Boolean).sort(),
        cvs: cvs.filter(Boolean).sort()
      };

      this.cacheManager.set(this.FILTER_VALUES_CACHE_KEY, filterValues, 10 * 60 * 1000);
      return filterValues;
    } catch (error) {
      console.error('Error getting filter values:', error);
      // Fallback to loadAll method
      const units = await this.loadAll();
      const baseNames = new Set();
      const cvs = new Set();

      units.forEach(unit => {
        if (unit.name) {
          baseNames.add(unit.name.split('［')[0]);
        }
        if (unit.cv) {
          cvs.add(unit.cv);
        }
      });

      const filterValues = {
        baseNames: Array.from(baseNames).sort(),
        cvs: Array.from(cvs).sort()
      };

      this.cacheManager.set(this.FILTER_VALUES_CACHE_KEY, filterValues, 10 * 60 * 1000);
      return filterValues;
    }
  }

  /**
   * Save all units to MongoDB
   * Optimized with bulk operations
   * @param {Array} units - Array of unit objects
   * @returns {Promise<boolean>} Success status
   */
  async saveAll(units) {
    try {
      await Unit.deleteMany({});
      if (units.length > 0) {
        // Use ordered: false for better performance, continue on errors
        await Unit.insertMany(units, { ordered: false });
      }
      // Invalidate cache
      this.cacheManager.invalidateUnits();
      return true;
    } catch (error) {
      console.error('Error saving units:', error);
      return false;
    }
  }
}

module.exports = MongoUnitRepository;

