const express = require('express');
const router = express.Router();
const { createRoom, updateRoom, deleteRoom } = require('../../controllers/roomController');
const { protect } = require('../../middlewares/auth');
const authorize = require('../../middlewares/role');

router.post('/', protect, authorize('owner'), createRoom);
router.route('/:id')
  .put(protect, authorize('owner'), updateRoom)
  .delete(protect, authorize('owner'), deleteRoom);

module.exports = router;
