const express = require('express');
const router = express.Router();
const AuthMiddleware = require('../middleware/AuthMiddleware');
const UnitController = require('../services/UnitController');
const UserService = require('../services/UserService');
const SessionManager = require('../services/SessionManager');
const ViewDataBuilder = require('../services/ViewDataBuilder');
const BaseRouteHandler = require('../middleware/BaseRouteHandler');

const unitController = new UnitController();
const userService = new UserService();
const sessionManager = new SessionManager();
const viewDataBuilder = new ViewDataBuilder();

/**
 * GET /unowned-units - Display units user doesn't own with pagination and filter
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ được chuyển sang UnitController
 */
router.get('/', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  const loggedUser = sessionManager.getLoggedUser(req.session);
  const filterParams = unitController.filterService.parseFilterParams(req.query);
  const page = unitController.paginationService.parsePage(req.query);
  const result = await unitController.getUnownedUnits(loggedUser, filterParams, page);

  // Get added units from session for toast
  const addedUnits = sessionManager.getAndClearAddedUnits(req.session);

  const viewData = viewDataBuilder.buildUnownedUnitsViewData(result, addedUnits);
  res.render('unowned-units', viewData);
}));

/**
 * POST /unowned-units - Add multiple units to owned list
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ được chuyển sang services
 */
router.post('/', AuthMiddleware.requireAuth(), BaseRouteHandler.asyncHandler(async (req, res) => {
  let loggedUser = sessionManager.getLoggedUser(req.session);
  const { action } = req.body;
  // FIX: body-parser converts unitNames[] to unitNames
  const unitNames = req.body.unitNames || req.body['unitNames[]'];

  // Track added units BEFORE modifying
  const addedUnits = [];

  if (action === 'addMultiple' && unitNames) {
    const names = Array.isArray(unitNames) ? unitNames : [unitNames];
    
    if (!loggedUser.ownedUnitNames) {
      loggedUser.ownedUnitNames = [];
    }
    
    // Add all selected units and track new ones
    for (const unitName of names) {
      if (!loggedUser.ownedUnitNames.includes(unitName)) {
        addedUnits.push(unitName);
      }
      loggedUser = await userService.addUnit(loggedUser, unitName);
    }
    
    // Update session
    sessionManager.updateLoggedUser(req.session, loggedUser);
  }

  // Store added units with image info for toast notification
  if (addedUnits.length > 0) {
    const addedUnitsWithInfo = await unitController.prepareAddedUnitsInfo(addedUnits);
    sessionManager.setAddedUnits(req.session, addedUnitsWithInfo);
  }

  res.redirect('/unowned-units');
}));

module.exports = router;

