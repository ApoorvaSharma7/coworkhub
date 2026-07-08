const express = require('express');
const router = express.Router();
const { createBooking, getUserBookings, cancelBooking } = require('../../controllers/bookingController');
const { protect } = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const { createBookingSchema } = require('../../validations/bookingValidation');

router.route('/')
  .post(protect, validate(createBookingSchema), createBooking)
  .get(protect, getUserBookings);

router.patch('/:id/cancel', protect, cancelBooking);

module.exports = router;
