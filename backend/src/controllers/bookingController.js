const Booking = require('../models/Booking');
const Room = require('../models/Room');
const checkAvailability = require('../utils/availability');
const catchAsync = require('../utils/catchAsync');

exports.createBooking = catchAsync(async (req, res) => {
  const { roomId, startTime, endTime } = req.body;
  const room = await Room.findById(roomId);
  if (!room) return res.status(404).json({ message: 'Room not found' });

  const isAvailable = await checkAvailability(roomId, startTime, endTime);
  if (!isAvailable) {
    return res.status(400).json({ message: 'Room is not available for the selected time slot' });
  }

  const hours = (new Date(endTime) - new Date(startTime)) / 36e5;
  const totalPrice = hours * room.pricePerHour;

  const booking = await Booking.create({
    userId: req.user._id,
    roomId,
    startTime,
    endTime,
    totalPrice,
    status: 'confirmed'
  });
  
  // Emit event via socket (to be implemented via event emitter or directly)
  if (req.app.get('io')) {
    req.app.get('io').emit('booking_created', booking);
  }

  res.status(201).json(booking);
});

exports.getUserBookings = catchAsync(async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id }).populate({
    path: 'roomId',
    populate: { path: 'workspaceId', select: 'name location' }
  });
  res.json(bookings);
});

exports.cancelBooking = catchAsync(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (booking.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  booking.status = 'cancelled';
  await booking.save();
  
  if (req.app.get('io')) {
    req.app.get('io').emit('booking_cancelled', booking);
  }

  res.json(booking);
});
