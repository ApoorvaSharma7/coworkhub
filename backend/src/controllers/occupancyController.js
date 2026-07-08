const Booking = require('../models/Booking');
const Workspace = require('../models/Workspace');
const Room = require('../models/Room');
const catchAsync = require('../utils/catchAsync');

exports.getOwnerOccupancy = catchAsync(async (req, res) => {
  const workspaces = await Workspace.find({ ownerId: req.user._id });
  const workspaceIds = workspaces.map(w => w._id);
  const rooms = await Room.find({ workspaceId: { $in: workspaceIds } });
  const roomIds = rooms.map(r => r._id);
  
  const activeBookings = await Booking.find({
    roomId: { $in: roomIds },
    status: 'confirmed'
  }).populate('roomId');
  
  const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  res.json({ totalWorkspaces: workspaces.length, totalRooms: rooms.length, activeBookings: activeBookings.length, totalRevenue });
});
