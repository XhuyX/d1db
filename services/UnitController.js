const UnitRepository = require('../repositories/MongoUnitRepository');
const UnitFilterService = require('./UnitFilterService');
const PaginationService = require('./PaginationService');
const ErrorHandler = require('../utils/ErrorHandler');
const CONSTANTS = require('../config/constants');

/**
 * UnitController - Business Logic Controller for Units
 * Single Responsibility: Điều phối logic nghiệp vụ liên quan đến units
 * SRP: Tách logic nghiệp vụ khỏi routes
 */
class UnitController {
  constructor() {
    this.unitRepository = new UnitRepository();
    this.filterService = new UnitFilterService();
    this.paginationService = new PaginationService();
  }

  /**
   * Get all units with filtering and pagination
   * @param {Object} filterParams - Filter parameters
   * @param {number} page - Page number
   * @returns {Promise<Object>} Units data with pagination
   */
  async getAllUnits(filterParams = {}, page = CONSTANTS.PAGINATION.DEFAULT_PAGE) {
    try {
      const itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE;
      const [{ items: paginatedUnits, total }, allUnits, filterValues] = await Promise.all([
        this.unitRepository.queryUnits(filterParams, {
          page,
          itemsPerPage,
          sortField: filterParams.sort,
          sortOrder: filterParams.order
        }),
        this.unitRepository.loadAll(),
        this.unitRepository.getFilterValues()
      ]);

      const pagination = this.paginationService.buildPagination(
        total,
        page,
        itemsPerPage,
        paginatedUnits.length
      );

      return {
        success: true,
        units: paginatedUnits,
        allUnits, // For client-side filtering
        pagination,
        filterValues,
        filterParams: this.filterService.parseFilterParams(filterParams),
        errorMessage: total === 0 ? CONSTANTS.MESSAGES.INFO.NO_UNITS_FOUND : null
      };
    } catch (error) {
      return ErrorHandler.handleError(error, CONSTANTS.MESSAGES.ERROR.LOAD_UNITS, {
        operation: 'getAllUnits'
      });
    }
  }

  /**
   * Get user's owned units with filtering and pagination
   * @param {Object} user - User object
   * @param {Object} filterParams - Filter parameters
   * @param {number} page - Page number
   * @returns {Promise<Object>} Owned units data with pagination
   */
  async getOwnedUnits(user, filterParams = {}, page = CONSTANTS.PAGINATION.DEFAULT_PAGE) {
    try {
      const itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE;
      const ownedUnitNames = user?.ownedUnitNames || [];

      const [allUnits, queryResult] = await Promise.all([
        this.unitRepository.loadAll(),
        this.unitRepository.queryOwnedUnits(ownedUnitNames, filterParams, {
          page,
          itemsPerPage,
          sortField: filterParams.sort,
          sortOrder: filterParams.order
        })
      ]);

      const ownedUnitsAll = this.filterService.filterOwnedUnits(allUnits, user);
      const ownedUnitsFiltered = this.filterService.filterUnits(ownedUnitsAll, filterParams);
      const filterValues = this.filterService.extractFilterValues(ownedUnitsAll);

      const pagination = this.paginationService.buildPagination(
        queryResult.total,
        page,
        itemsPerPage,
        queryResult.items.length
      );

      return {
        success: true,
        units: queryResult.items,
        allUnits,
        allOwnedUnits: ownedUnitsFiltered, // Filtered owned units for client-side logic
        pagination,
        filterValues,
        filterParams: this.filterService.parseFilterParams(filterParams),
        totalOwnedCount: ownedUnitsAll.length,
        filteredOwnedCount: ownedUnitsFiltered.length
      };
    } catch (error) {
      return ErrorHandler.handleError(error, CONSTANTS.MESSAGES.ERROR.LOAD_UNITS, {
        operation: 'getOwnedUnits'
      });
    }
  }

  /**
   * Get units not owned by user with filtering and pagination
   * @param {Object} user - User object
   * @param {Object} filterParams - Filter parameters
   * @param {number} page - Page number
   * @returns {Promise<Object>} Unowned units data with pagination
   */
  async getUnownedUnits(user, filterParams = {}, page = CONSTANTS.PAGINATION.DEFAULT_PAGE) {
    try {
      const itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE;
      const ownedUnitNames = user?.ownedUnitNames || [];

      const [allUnits, queryResult] = await Promise.all([
        this.unitRepository.loadAll(),
        this.unitRepository.queryUnownedUnits(ownedUnitNames, filterParams, {
          page,
          itemsPerPage,
          sortField: filterParams.sort,
          sortOrder: filterParams.order
        })
      ]);

      const unownedUnitsAll = this.filterService.filterUnownedUnits(allUnits, user);
      const unownedUnitsFiltered = this.filterService.filterUnits(unownedUnitsAll, filterParams);

      const pagination = this.paginationService.buildPagination(
        queryResult.total,
        page,
        itemsPerPage,
        queryResult.items.length
      );

      return {
        success: true,
        units: queryResult.items,
        allUnownedUnits: unownedUnitsFiltered, // Filtered list for client-side logic
        allUnits,
        pagination,
        filterParams: this.filterService.parseFilterParams(filterParams),
        totalUnownedCount: unownedUnitsAll.length,
        filteredUnownedCount: unownedUnitsFiltered.length,
        totalAllCount: allUnits.length
      };
    } catch (error) {
      return ErrorHandler.handleError(error, CONSTANTS.MESSAGES.ERROR.LOAD_UNITS, {
        operation: 'getUnownedUnits'
      });
    }
  }

  /**
   * Get unit by name
   * @param {string} unitName - Unit name
   * @returns {Promise<Object|null>} Unit object or null
   */
  async getUnitByName(unitName) {
    try {
      return await this.unitRepository.findByName(unitName);
    } catch (error) {
      console.error('Error getting unit by name:', error);
      return null;
    }
  }

  /**
   * Get units by names
   * @param {Array<string>} unitNames - Array of unit names
   * @returns {Promise<Array>} Array of unit objects
   */
  async getUnitsByNames(unitNames) {
    try {
      return await this.unitRepository.findByNames(unitNames);
    } catch (error) {
      console.error('Error getting units by names:', error);
      return [];
    }
  }

  /**
   * Prepare added units info for toast notification
   * Optimized with Map for O(1) lookup instead of O(n) find
   * @param {Array<string>} addedUnitNames - Array of unit names that were added
   * @returns {Promise<Array>} Array of unit info objects
   */
  async prepareAddedUnitsInfo(addedUnitNames) {
    if (!addedUnitNames || addedUnitNames.length === 0) {
      return [];
    }

    const allUnits = await this.unitRepository.loadAll();
    // Use Map for O(1) lookup instead of O(n) find
    const unitMap = new Map(allUnits.map(u => [u.name, u]));
    
    return addedUnitNames.map(unitName => {
      const unit = unitMap.get(unitName);
      return {
        name: unitName,
        imgLink: unit ? unit.imgLink : '',
        isSsr: unit ? unit.isSsr : false
      };
    });
  }
}

module.exports = UnitController;




