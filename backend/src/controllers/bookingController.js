const { validationResult } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Workspace = require('../models/Workspace');

// Converts "HH:MM" to minutes for easy overlap comparison
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// @desc    Create a booking for a desk/room
// @route   POST /api/bookings
// @access  Private (member, owner, admin)
const createBooking = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { roomId, date, startTime, endTime } = req.body;

  const room = await Room.findById(roomId);
  if (!room || !room.isActive) {
    return res.status(404).json({ message: 'Room/desk not found or unavailable' });
  }

  const startM = toMinutes(startTime);
  const endM = toMinutes(endTime);
  if (endM <= startM) {
    return res.status(400).json({ message: 'endTime must be after startTime' });
  }

  // Clash detection: find any confirmed booking on the same room/date
  // whose time range overlaps the requested range.
  const existingBookings = await Booking.find({
    room: roomId,
    date,
    status: 'confirmed',
  });

  const hasClash = existingBookings.some((b) => {
    const bStart = toMinutes(b.startTime);
    const bEnd = toMinutes(b.endTime);
    return startM < bEnd && endM > bStart;
  });

  if (hasClash) {
    return res.status(409).json({ message: 'This room/desk is already booked for the selected time slot' });
  }

  const hours = (endM - startM) / 60;
  const totalPrice = Math.round(hours * room.pricePerHour * 100) / 100;

  const booking = await Booking.create({
    user: req.user._id,
    workspace: room.workspace,
    room: room._id,
    date,
    startTime,
    endTime,
    totalPrice,
  });

  const populated = await booking.populate([
    { path: 'room', select: 'name type' },
    { path: 'workspace', select: 'name location' },
  ]);

  res.status(201).json(populated);
});

// @desc    Get logged-in user's bookings (their booking history)
// @route   GET /api/bookings/mine
// @access  Private
const getMyBookings = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('room', 'name type')
      .populate('workspace', 'name location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({
    data: bookings,
    pagination: { total, page, pages: Math.ceil(total / limit) || 1, limit },
  });
});

// @desc    Get bookings for a workspace (owner/admin view)
// @route   GET /api/bookings/workspace/:workspaceId
// @access  Private (owner, admin)
const getWorkspaceBookings = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId);
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' });

  if (workspace.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized for this workspace' });
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = { workspace: workspace._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.date) filter.date = req.query.date;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email')
      .populate('room', 'name type')
      .sort({ date: -1, startTime: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({
    data: bookings,
    pagination: { total, page, pages: Math.ceil(total / limit) || 1, limit },
  });
});

// @desc    Cancel a booking
// @route   PATCH /api/bookings/:id/cancel
// @access  Private (booking owner, workspace owner, admin)
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const workspace = await Workspace.findById(booking.workspace);
  const isBookingOwner = booking.user.toString() === req.user._id.toString();
  const isWorkspaceOwner = workspace && workspace.owner.toString() === req.user._id.toString();

  if (!isBookingOwner && !isWorkspaceOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to cancel this booking' });
  }

  if (booking.status !== 'confirmed') {
    return res.status(400).json({ message: `Booking is already ${booking.status}` });
  }

  booking.status = 'cancelled';
  await booking.save();

  res.json({ message: 'Booking cancelled', booking });
});

module.exports = { createBooking, getMyBookings, getWorkspaceBookings, cancelBooking };
