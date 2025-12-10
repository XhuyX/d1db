const express = require('express');
const router = express.Router();
const EquipmentRepository = require('../repositories/MongoEquipmentRepository');
const ViewDataBuilder = require('../services/ViewDataBuilder');
const BaseRouteHandler = require('../middleware/BaseRouteHandler');

const equipmentRepository = new EquipmentRepository();
const viewDataBuilder = new ViewDataBuilder();

/**
 * GET /equipments - Display all equipment
 * SRP: Route chỉ xử lý HTTP request/response
 */
router.get('/', BaseRouteHandler.asyncHandler(async (req, res) => {
  const equipmentList = await equipmentRepository.loadAll();
  const viewData = viewDataBuilder.buildEquipmentViewData(equipmentList);
  res.render('equipment', viewData);
}));

module.exports = router;

