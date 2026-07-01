const asyncHandler = require('../utils/asyncHandler');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Workspace = require('../models/Workspace');

// @desc    Occupancy + booking summary for a workspace (owner dashboard)
// @route   GET /api/occupancy/:workspaceId
// @access  Private (owner, admin)
const getWorkspaceOccupancy = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' });

  if (workspace.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized for this workspace' });
  }

  const totalRooms = await Room.countDocuments({ workspace: workspaceId, isActive: true });

  const today = new Date().toISOString().slice(0, 10);

  const [todaysBookings, totalBookings, revenueAgg, statusBreakdown, bookingsByRoom] = await Promise.all([
    Booking.countDocuments({ workspace: workspaceId, date: today, status: 'confirmed' }),
    Booking.countDocuments({ workspace: workspaceId }),
    Booking.aggregate([
      { $match: { workspace: workspace._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Booking.aggregate([
      { $match: { workspace: workspace._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { workspace: workspace._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: '$room', bookingCount: { $sum: 1 } } },
      { $sort: { bookingCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'rooms',
          localField: '_id',
          foreignField: '_id',
          as: 'room',
        },
      },
      { $unwind: '$room' },
      { $project: { roomName: '$room.name', roomType: '$room.type', bookingCount: 1 } },
    ]),
  ]);

  const occupancyRate = totalRooms > 0 ? Math.round((todaysBookings / totalRooms) * 100) : 0;

  res.json({
    workspace: { id: workspace._id, name: workspace.name },
    totalRooms,
    todaysBookings,
    occupancyRatePercent: occupancyRate,
    totalBookingsAllTime: totalBookings,
    totalRevenue: revenueAgg[0]?.total || 0,
    statusBreakdown,
    mostBookedRooms: bookingsByRoom,
  });
});

module.exports = { getWorkspaceOccupancy };
