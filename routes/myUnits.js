const express = require('express');
const router = express.Router();
const AuthMiddleware = require('../middleware/AuthMiddleware');
const UnitController = require('../services/UnitController');
const UserService = require('../services/UserService');
const SessionManager = require('../services/SessionManager');
const ViewDataBuilder = require('../services/ViewDataBuilder');
const BaseRouteHandler = require('../middleware/BaseRouteHandler');
const CONSTANTS = require('../config/constants');

const unitController = new UnitController();
const userService = new UserService();
const sessionManager = new SessionManager();
const viewDataBuilder = new ViewDataBuilder();

/**
 * GET /my-units - Display user's owned units with pagination and filter
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ được chuyển sang UnitController
 */
router.get('/', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const loggedUser = sessionManager.getLoggedUser(req.session);
  const filterParams = unitController.filterService.parseFilterParams(req.query);
  const page = unitController.paginationService.parsePage(req.query);
  const result = await unitController.getOwnedUnits(loggedUser, filterParams, page);

  // Get added/removed units from session for toast
  const addedUnits = sessionManager.getAndClearAddedUnits(req.session);
  const removedUnits = sessionManager.getAndClearRemovedUnits(req.session);

  const viewData = viewDataBuilder.buildMyUnitsViewData(result, addedUnits, removedUnits);
  res.render('my-units', viewData);
}));

/**
 * POST /my-units - Add/remove units
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ được chuyển sang services
 */
router.post('/', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  let loggedUser = sessionManager.getLoggedUser(req.session);
  const { action, unitName } = req.body;
  // FIX: body-parser converts unitNames[] to unitNames
  const unitNames = req.body.unitNames || req.body['unitNames[]'];

  // Track added/removed units BEFORE modifying
  const addedUnits = [];
  const removedUnits = [];

  if (action === 'add' && unitName) {
    if (!loggedUser.ownedUnitNames || !loggedUser.ownedUnitNames.includes(unitName)) {
      addedUnits.push(unitName);
    }
    loggedUser = await userService.addUnit(loggedUser, unitName);
  } else if (action === 'remove' && unitName) {
    removedUnits.push(unitName);
    loggedUser = await userService.removeUnit(loggedUser, unitName);
  } else if (action === 'addMultiple' && unitNames) {
    const names = Array.isArray(unitNames) ? unitNames : [unitNames];
    
    // Track which units are actually new
    names.forEach(name => {
      if (!loggedUser.ownedUnitNames || !loggedUser.ownedUnitNames.includes(name)) {
        addedUnits.push(name);
      }
    });
    
    // Now add them
    for (const name of names) {
      loggedUser = await userService.addUnit(loggedUser, name);
    }
  }

  // Update session with latest data
  sessionManager.updateLoggedUser(req.session, loggedUser);
  
  // Store added units with image info for toast notification
  if (addedUnits.length > 0) {
    const addedUnitsWithInfo = await unitController.prepareAddedUnitsInfo(addedUnits);
    sessionManager.setAddedUnits(req.session, addedUnitsWithInfo);
  }
  if (removedUnits.length > 0) {
    const removedUnitsWithInfo = await unitController.prepareAddedUnitsInfo(removedUnits);
    sessionManager.setRemovedUnits(req.session, removedUnitsWithInfo);
  }
  
  res.redirect('/my-units');
}));

module.exports = router;

