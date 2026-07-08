const Booking = require('../models/Booking');

const checkAvailability = async (roomId, startTime, endTime) => {
  const overlappingBookings = await Booking.find({
    roomId,
    status: { $in: ['confirmed', 'pending'] },
    $or: [
      { startTime: { $lt: endTime, $gte: startTime } },
      { endTime: { $gt: startTime, $lte: endTime } },
      { startTime: { $lte: startTime }, endTime: { $gte: endTime } }
    ]
  });
  return overlappingBookings.length === 0;
};

module.exports = checkAvailability;
