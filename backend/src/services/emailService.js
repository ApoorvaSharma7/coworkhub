const logger = require('../utils/logger');

const sendBookingConfirmationEmail = async (booking) => {
  logger.info('Booking confirmation email queued', {
    bookingId: booking._id?.toString?.() || booking.id,
    userId: booking.user?.toString?.() || booking.user,
  });
  return true;
};

const sendBookingCancellationEmail = async (booking) => {
  logger.info('Booking cancellation email queued', {
    bookingId: booking._id?.toString?.() || booking.id,
    userId: booking.user?.toString?.() || booking.user,
  });
  return true;
};

module.exports = {
  sendBookingConfirmationEmail,
  sendBookingCancellationEmail,
};