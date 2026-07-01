const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getMyBookings,
  getWorkspaceBookings,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

const bookingValidation = [
  body('roomId').notEmpty().withMessage('roomId is required'),
  body('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('date must be in YYYY-MM-DD format'),
  body('startTime')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('startTime must be in HH:MM format'),
  body('endTime')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('endTime must be in HH:MM format'),
];

router.post('/', protect, bookingValidation, createBooking);
router.get('/mine', protect, getMyBookings);
router.get('/workspace/:workspaceId', protect, authorize('owner', 'admin'), getWorkspaceBookings);
router.patch('/:id/cancel', protect, cancelBooking);

module.exports = router;
