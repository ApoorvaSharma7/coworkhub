const express = require('express');
const { updateRoom, deleteRoom } = require('../controllers/roomController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

router.put('/:id', protect, authorize('owner', 'admin'), updateRoom);
router.delete('/:id', protect, authorize('owner', 'admin'), deleteRoom);

module.exports = router;
