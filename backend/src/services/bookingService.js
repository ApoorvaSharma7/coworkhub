const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Workspace = require('../models/Workspace');
const { BOOKING_STATUS, HTTP_STATUS, ROLES } = require('../constants');
const { emitBookingCreated, emitBookingCancelled } = require('../sockets/bookingEvents');
const { sendBookingConfirmationEmail, sendBookingCancellationEmail } = require('./emailService');
const { isValidTimeRange, toMinutes } = require('../utils/availability');

const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const buildQuote = async ({ roomId, date, startTime, endTime }) => {
  const room = await Room.findById(roomId).populate('workspace', 'name location isActive');

  if (!room || !room.isActive || !room.workspace || !room.workspace.isActive) {
    throw createHttpError('Room/desk not found or unavailable', HTTP_STATUS.NOT_FOUND);
  }

  if (!isValidTimeRange(startTime, endTime)) {
    throw createHttpError('endTime must be after startTime', HTTP_STATUS.BAD_REQUEST);
  }

  const conflictingBooking = await Booking.findOne({
    room: room._id,
    date,
    status: BOOKING_STATUS.CONFIRMED,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });

  if (conflictingBooking) {
    throw createHttpError('This room/desk is already booked for the selected time slot', HTTP_STATUS.CONFLICT);
  }

  const startMinutes = toMinutes(startTime);
  const endMinutes = toMinutes(endTime);
  const hours = (endMinutes - startMinutes) / 60;
  const totalPrice = Math.round(hours * room.pricePerHour * 100) / 100;

  return {
    room,
    workspace: room.workspace,
    date,
    startTime,
    endTime,
    durationHours: hours,
    totalPrice,
  };
};

const getBookingQuote = async ({ roomId, date, startTime, endTime }) => {
  const quote = await buildQuote({ roomId, date, startTime, endTime });

  return {
    room: {
      id: quote.room._id,
      name: quote.room.name,
      type: quote.room.type,
      capacity: quote.room.capacity,
      pricePerHour: quote.room.pricePerHour,
    },
    workspace: {
      id: quote.workspace._id,
      name: quote.workspace.name,
      location: quote.workspace.location,
    },
    schedule: {
      date: quote.date,
      startTime: quote.startTime,
      endTime: quote.endTime,
      durationHours: quote.durationHours,
    },
    totalPrice: quote.totalPrice,
  };
};

const createBooking = async ({ user, roomId, date, startTime, endTime }) => {
  const quote = await buildQuote({ roomId, date, startTime, endTime });

  const booking = await Booking.create({
    user: user._id,
    workspace: quote.workspace._id,
    room: quote.room._id,
    date: quote.date,
    startTime: quote.startTime,
    endTime: quote.endTime,
    totalPrice: quote.totalPrice,
  });

  const populated = await booking.populate([
    { path: 'room', select: 'name type' },
    { path: 'workspace', select: 'name location' },
    { path: 'user', select: 'name email role' },
  ]);

  await sendBookingConfirmationEmail(populated);
  emitBookingCreated(populated);

  return populated;
};

const getMyBookings = async ({ userId, query }) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(query.limit, 10) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = { user: userId };
  if (query.status) filter.status = query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('room', 'name type')
      .populate('workspace', 'name location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    data: bookings,
    pagination: { total, page, pages: Math.ceil(total / limit) || 1, limit },
  };
};

const getWorkspaceBookings = async ({ workspaceId, user, query }) => {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    throw createHttpError('Workspace not found', HTTP_STATUS.NOT_FOUND);
  }

  if (workspace.owner.toString() !== user._id.toString() && user.role !== ROLES.ADMIN) {
    throw createHttpError('Not authorized for this workspace', HTTP_STATUS.FORBIDDEN);
  }

  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(query.limit, 10) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = { workspace: workspace._id };
  if (query.status) filter.status = query.status;
  if (query.date) filter.date = query.date;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email')
      .populate('room', 'name type')
      .sort({ date: -1, startTime: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    data: bookings,
    pagination: { total, page, pages: Math.ceil(total / limit) || 1, limit },
  };
};

const cancelBooking = async ({ bookingId, user }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError('Booking not found', HTTP_STATUS.NOT_FOUND);
  }

  const workspace = await Workspace.findById(booking.workspace);
  const isBookingOwner = booking.user.toString() === user._id.toString();
  const isWorkspaceOwner = workspace && workspace.owner.toString() === user._id.toString();

  if (!isBookingOwner && !isWorkspaceOwner && user.role !== ROLES.ADMIN) {
    throw createHttpError('Not authorized to cancel this booking', HTTP_STATUS.FORBIDDEN);
  }

  if (booking.status !== BOOKING_STATUS.CONFIRMED) {
    throw createHttpError(`Booking is already ${booking.status}`, HTTP_STATUS.BAD_REQUEST);
  }

  booking.status = BOOKING_STATUS.CANCELLED;
  await booking.save();

  const populated = await booking.populate([
    { path: 'room', select: 'name type' },
    { path: 'workspace', select: 'name location' },
  ]);

  await sendBookingCancellationEmail(populated);
  emitBookingCancelled(populated);

  return populated;
};

module.exports = {
  toMinutes,
  getBookingQuote,
  createBooking,
  getMyBookings,
  getWorkspaceBookings,
  cancelBooking,
};
