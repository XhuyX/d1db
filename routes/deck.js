const express = require('express');
const router = express.Router();
const AuthMiddleware = require('../middleware/AuthMiddleware');
const UnitRepository = require('../repositories/MongoUnitRepository');
const EquipmentRepository = require('../repositories/MongoEquipmentRepository');
const UserService = require('../services/UserService');
const StatsCalculationService = require('../services/StatsCalculationService');
const DeckAnalysisService = require('../services/DeckAnalysisService');
const SessionManager = require('../services/SessionManager');
const ViewDataBuilder = require('../services/ViewDataBuilder');
const BaseRouteHandler = require('../middleware/BaseRouteHandler');
const CONSTANTS = require('../config/constants');
const advancedFilterKeywords = require('../config/advancedFilters');

const unitRepository = new UnitRepository();
const equipmentRepository = new EquipmentRepository();
const userService = new UserService();
const statsCalculationService = new StatsCalculationService();
const deckAnalysisService = new DeckAnalysisService();
const sessionManager = new SessionManager();
const viewDataBuilder = new ViewDataBuilder();

/**
 * GET /deck - Display deck builder
 */
router.get('/', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const loggedUser = sessionManager.getLoggedUser(req.session);
  const [allUnits, allEquipment, deck] = await Promise.all([
    unitRepository.loadAll(),
    equipmentRepository.loadAll(),
    userService.getDeck(loggedUser.username)
  ]);
  
  // Get owned units - use Map for O(1) lookup instead of O(n) filter
  const ownedUnitNamesSet = new Set(loggedUser.ownedUnitNames || []);
  const ownedUnits = allUnits.filter(u => ownedUnitNamesSet.has(u.name));

  // Create unit map for O(1) lookup
  const unitMap = new Map(allUnits.map(u => [u.name, u]));

  // Get units in deck
  const mainUnits = deck.mainUnits.map(name => name ? unitMap.get(name) || null : null);
  const supportUnits = deck.supportUnits.map(name => name ? unitMap.get(name) || null : null);

  // Calculate stats for each slot (main units)
  const slotStats = await Promise.all(mainUnits.map(async (unit, index) => {
    if (!unit) return null;
    const equipmentList = deck.mainEquipment[index] || [];
    const supportUnit = supportUnits[index];
    
    // For main unit calculation, use base support unit stats (50% added)
    // Equipment on support unit doesn't affect main unit's final stats
    return await statsCalculationService.calculateFinalStats(unit, equipmentList, supportUnit);
  }));

  // Calculate support unit stats with equipment for display
  const supportSlotStats = await Promise.all(supportUnits.map(async (unit, index) => {
    if (!unit) return null;
    const equipmentList = deck.supportEquipment[index] || [];
    return await statsCalculationService.calculateFinalStats(unit, equipmentList, null);
  }));

  // Analyze buffs and debuffs
  const { individualBuffs, individualDebuffs, partyBuffs, partyDebuffs } = 
    deckAnalysisService.analyzeBuffsAndDebuffs(mainUnits, supportUnits, deck.mainEquipment, allEquipment);

  const deckData = {
    deck,
    mainUnits,
    supportUnits,
    ownedUnits,
    allUnits,
    allEquipment,
    slotStats,
    supportSlotStats,
    individualBuffs,
    individualDebuffs,
    partyBuffs,
    partyDebuffs,
    advancedFilterKeywords
  };

  const viewData = viewDataBuilder.buildDeckViewData(deckData);
  res.render('deck', viewData);
}));

/**
 * POST /deck/set-unit - Set main or support unit
 */
router.post('/set-unit', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const { slotIndex, unitName, unitType } = req.body; // unitType: 'main' or 'support'
  const loggedUser = sessionManager.getLoggedUser(req.session);
  const deck = await userService.getDeck(loggedUser.username);

  if (unitType === 'main') {
    deck.mainUnits[slotIndex] = unitName || null;
    // Clear equipment when removing unit
    if (!unitName) {
      deck.mainEquipment[slotIndex] = Array(CONSTANTS.DECK.EQUIPMENT_PER_UNIT).fill(null);
    }
  } else if (unitType === 'support') {
    deck.supportUnits[slotIndex] = unitName || null;
    // Clear equipment when removing unit
    if (!unitName) {
      deck.supportEquipment[slotIndex] = Array(CONSTANTS.DECK.EQUIPMENT_PER_UNIT).fill(null);
    }
  }

  await userService.saveDeck(loggedUser.username, deck);
  BaseRouteHandler.sendJsonSuccess(res, { deck });
}));

/**
 * POST /deck/set-equipment - Set equipment for a unit
 */
router.post('/set-equipment', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const { slotIndex, equipmentIndex, equipmentName, unitType } = req.body;
  const loggedUser = sessionManager.getLoggedUser(req.session);
  const deck = await userService.getDeck(loggedUser.username);

  const equipmentArray = unitType === 'main' 
    ? deck.mainEquipment 
    : deck.supportEquipment;

  if (!equipmentArray[slotIndex]) {
    equipmentArray[slotIndex] = Array(CONSTANTS.DECK.EQUIPMENT_PER_UNIT).fill(null);
  }

  equipmentArray[slotIndex][equipmentIndex] = equipmentName || null;

  await userService.saveDeck(loggedUser.username, deck);
  BaseRouteHandler.sendJsonSuccess(res, { deck });
}));

/**
 * GET /deck/stats/:slotIndex - Get detailed stats for a slot
 */
router.get('/stats/:slotIndex', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const slotIndex = parseInt(req.params.slotIndex);
  const unitType = req.query.unitType || 'main'; // 'main' or 'support'
  const loggedUser = sessionManager.getLoggedUser(req.session);
  
  const [allUnits, deck] = await Promise.all([
    unitRepository.loadAll(),
    userService.getDeck(loggedUser.username)
  ]);

  // Use Map for O(1) lookup
  const unitMap = new Map(allUnits.map(u => [u.name, u]));

  const mainUnit = deck.mainUnits[slotIndex] ? unitMap.get(deck.mainUnits[slotIndex]) || null : null;
  const supportUnit = deck.supportUnits[slotIndex] ? unitMap.get(deck.supportUnits[slotIndex]) || null : null;

  if (unitType === 'main') {
    if (!mainUnit) {
      return BaseRouteHandler.handleJsonError(res, 'No main unit in this slot', 404);
    }

    const mainEquipment = deck.mainEquipment[slotIndex] || [];
    const supportEquipment = deck.supportEquipment[slotIndex] || [];
    
    // Calculate support stats with equipment for display
    const [supportStatsWithEquip, mainStats] = await Promise.all([
      supportUnit 
        ? statsCalculationService.calculateFinalStats(supportUnit, supportEquipment, null)
        : null,
      statsCalculationService.calculateFinalStats(mainUnit, mainEquipment, supportUnit)
    ]);

    BaseRouteHandler.sendJsonSuccess(res, {
      mainUnit,
      supportUnit,
      mainStats,
      supportStats: supportStatsWithEquip
    });
  } else if (unitType === 'support') {
    if (!supportUnit) {
      return BaseRouteHandler.handleJsonError(res, 'No support unit in this slot', 404);
    }

    const supportEquipment = deck.supportEquipment[slotIndex] || [];
    const supportStats = await statsCalculationService.calculateFinalStats(supportUnit, supportEquipment, null);

    BaseRouteHandler.sendJsonSuccess(res, {
      supportUnit,
      supportStats
    });
  } else {
    return BaseRouteHandler.handleJsonError(res, 'Invalid unitType', 400);
  }
}));

module.exports = router;
