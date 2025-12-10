const CONSTANTS = require('../config/constants');
const ErrorHandler = require('../utils/ErrorHandler');

/**
 * ViewDataBuilder - Service for building view data
 * Single Responsibility: Chuẩn bị dữ liệu cho view rendering
 * DRY: Tái sử dụng logic xây dựng view data thay vì lặp lại trong routes
 */
class ViewDataBuilder {
  /**
   * Build view data for units list
   * @param {Object} result - Result from UnitController
   * @param {Array} addedUnits - Added units from session
   * @param {Array} removedUnits - Removed units from session
   * @returns {Object} View data object
   */
  buildUnitsListViewData(result, addedUnits = [], removedUnits = []) {
    if (!result.success) {
      return this.buildErrorViewData(
        result.message || CONSTANTS.MESSAGES.ERROR.LOAD_UNITS,
        this.getDefaultUnitsListData()
      );
    }

    return {
      unitsList: result.units,
      unitsJson: JSON.stringify(result.allUnits || []),
      baseNames: result.filterValues?.baseNames || [],
      cvs: result.filterValues?.cvs || [],
      currentPage: result.pagination?.currentPage || CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: result.pagination?.totalPages || 0,
      totalItems: result.pagination?.totalItems || 0,
      filterParams: result.filterParams || {},
      errorMessage: result.errorMessage || null,
      addedUnits: JSON.stringify(addedUnits),
      removedUnits: JSON.stringify(removedUnits)
    };
  }

  /**
   * Build view data for my-units page
   * @param {Object} result - Result from UnitController
   * @param {Array} addedUnits - Added units from session
   * @param {Array} removedUnits - Removed units from session
   * @returns {Object} View data object
   */
  buildMyUnitsViewData(result, addedUnits = [], removedUnits = []) {
    if (!result.success) {
      return this.buildErrorViewData(
        result.message || CONSTANTS.MESSAGES.ERROR.LOAD_UNITS,
        this.getDefaultMyUnitsData()
      );
    }

    return {
      myUnitsList: result.units,
      allUnitsList: result.allUnits || [],
      allOwnedUnits: result.allOwnedUnits || [],
      myUnitsJson: JSON.stringify(result.allOwnedUnits || []),
      allUnitsJson: JSON.stringify(result.allUnits || []),
      myUnitsListJson: JSON.stringify(result.allOwnedUnits || []),
      addedUnits: JSON.stringify(addedUnits),
      removedUnits: JSON.stringify(removedUnits),
      currentPage: result.pagination?.currentPage || CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: result.pagination?.totalPages || 0,
      totalItems: result.pagination?.totalItems || 0,
      filterParams: result.filterParams || {},
      baseNames: result.filterValues?.baseNames || [],
      cvs: result.filterValues?.cvs || [],
      totalOwnedCount: result.totalOwnedCount || 0,
      filteredOwnedCount: result.filteredOwnedCount || 0
    };
  }

  /**
   * Build view data for unowned-units page
   * @param {Object} result - Result from UnitController
   * @param {Array} addedUnits - Added units from session
   * @returns {Object} View data object
   */
  buildUnownedUnitsViewData(result, addedUnits = []) {
    if (!result.success) {
      return this.buildErrorViewData(
        result.message || CONSTANTS.MESSAGES.ERROR.LOAD_UNITS,
        this.getDefaultUnownedUnitsData()
      );
    }

    return {
      unownedUnitsList: result.units,
      unownedUnitsJson: JSON.stringify(result.allUnownedUnits || []),
      totalUnownedCount: result.totalUnownedCount || 0,
      totalAllCount: result.totalAllCount || 0,
      addedUnits: JSON.stringify(addedUnits),
      currentPage: result.pagination?.currentPage || CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: result.pagination?.totalPages || 0,
      totalItems: result.pagination?.totalItems || 0,
      filterParams: result.filterParams || {},
      filteredUnownedCount: result.filteredUnownedCount || 0
    };
  }

  /**
   * Build view data for equipment page
   * @param {Array} equipmentList - Array of equipment
   * @returns {Object} View data object
   */
  buildEquipmentViewData(equipmentList) {
    if (!equipmentList || equipmentList.length === 0) {
      return this.buildErrorViewData(
        CONSTANTS.MESSAGES.INFO.NO_EQUIPMENT_FOUND,
        {
          equipmentList: [],
          equipmentsJson: '[]'
        }
      );
    }

    return {
      equipmentList,
      equipmentsJson: JSON.stringify(equipmentList),
      errorMessage: null
    };
  }

  /**
   * Build view data for deck page
   * @param {Object} deckData - Deck data object
   * @returns {Object} View data object
   */
  buildDeckViewData(deckData) {
    return {
      deck: deckData.deck || {},
      mainUnits: deckData.mainUnits || [],
      supportUnits: deckData.supportUnits || [],
      ownedUnits: deckData.ownedUnits || [],
      allUnits: deckData.allUnits || [],
      allEquipment: deckData.allEquipment || [],
      slotStats: deckData.slotStats || [],
      supportSlotStats: deckData.supportSlotStats || [],
      individualBuffs: deckData.individualBuffs || [],
      individualDebuffs: deckData.individualDebuffs || [],
      partyBuffs: deckData.partyBuffs || [],
      partyDebuffs: deckData.partyDebuffs || [],
      ownedUnitsJson: JSON.stringify(deckData.ownedUnits || []),
      allEquipmentJson: JSON.stringify(deckData.allEquipment || []),
      advancedFilterKeywords: deckData.advancedFilterKeywords || {}
    };
  }

  /**
   * Build error view data
   * @param {string} message - Error message
   * @param {Object} defaultData - Default data structure
   * @returns {Object} Error view data
   */
  buildErrorViewData(message, defaultData = {}) {
    return ErrorHandler.createErrorViewData(message, defaultData);
  }

  /**
   * Get default units list data structure
   * @returns {Object} Default data structure
   */
  getDefaultUnitsListData() {
    return {
      unitsList: [],
      unitsJson: '[]',
      baseNames: [],
      cvs: [],
      currentPage: CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: 0,
      totalItems: 0,
      filterParams: {}
    };
  }

  /**
   * Get default my-units data structure
   * @returns {Object} Default data structure
   */
  getDefaultMyUnitsData() {
    return {
      myUnitsList: [],
      allUnitsList: [],
      allOwnedUnits: [],
      myUnitsJson: '[]',
      allUnitsJson: '[]',
      myUnitsListJson: '[]',
      addedUnits: '[]',
      removedUnits: '[]',
      currentPage: CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: 0,
      totalItems: 0,
      filterParams: {},
      baseNames: [],
      cvs: [],
      totalOwnedCount: 0,
      filteredOwnedCount: 0
    };
  }

  /**
   * Get default unowned-units data structure
   * @returns {Object} Default data structure
   */
  getDefaultUnownedUnitsData() {
    return {
      unownedUnitsList: [],
      unownedUnitsJson: '[]',
      totalUnownedCount: 0,
      totalAllCount: 0,
      addedUnits: '[]',
      currentPage: CONSTANTS.PAGINATION.DEFAULT_PAGE,
      totalPages: 0,
      totalItems: 0,
      filterParams: {},
      filteredUnownedCount: 0
    };
  }
}

module.exports = ViewDataBuilder;

