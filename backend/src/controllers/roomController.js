const Room = require('../models/Room');
const Workspace = require('../models/Workspace');
const catchAsync = require('../utils/catchAsync');

exports.createRoom = catchAsync(async (req, res) => {
  const workspace = await Workspace.findById(req.body.workspaceId);
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
  if (workspace.ownerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  const room = await Room.create(req.body);
  res.status(201).json(room);
});

exports.updateRoom = catchAsync(async (req, res) => {
  const room = await Room.findById(req.params.id).populate('workspaceId');
  if (!room) return res.status(404).json({ message: 'Room not found' });
  if (room.workspaceId.ownerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  Object.assign(room, req.body);
  const updatedRoom = await room.save();
  res.json(updatedRoom);
});

exports.deleteRoom = catchAsync(async (req, res) => {
  const room = await Room.findById(req.params.id).populate('workspaceId');
  if (!room) return res.status(404).json({ message: 'Room not found' });
  if (room.workspaceId.ownerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  await room.deleteOne();
  res.json({ message: 'Room removed' });
});
