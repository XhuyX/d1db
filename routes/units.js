const express = require('express');
const router = express.Router();
const UnitController = require('../services/UnitController');
const ViewDataBuilder = require('../services/ViewDataBuilder');
const BaseRouteHandler = require('../middleware/BaseRouteHandler');

const unitController = new UnitController();
const viewDataBuilder = new ViewDataBuilder();

/**
 * GET /characters - Display all units/characters with pagination and filter
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ được chuyển sang UnitController
 */
router.get('/', BaseRouteHandler.asyncHandler(async (req, res) => {
  const filterParams = unitController.filterService.parseFilterParams(req.query);
  const page = unitController.paginationService.parsePage(req.query);
  const result = await unitController.getAllUnits(filterParams, page);

  const viewData = viewDataBuilder.buildUnitsListViewData(result);
  res.render('unitList', viewData);
}));

module.exports = router;

