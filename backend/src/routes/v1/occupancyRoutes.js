const express = require('express');
const router = express.Router();
const { getOwnerOccupancy } = require('../../controllers/occupancyController');
const { protect } = require('../../middlewares/auth');
const authorize = require('../../middlewares/role');

router.get('/dashboard', protect, authorize('owner'), getOwnerOccupancy);

module.exports = router;
