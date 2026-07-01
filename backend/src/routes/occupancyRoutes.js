const express = require('express');
const { getWorkspaceOccupancy } = require('../controllers/occupancyController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

router.get('/:workspaceId', protect, authorize('owner', 'admin'), getWorkspaceOccupancy);

module.exports = router;
