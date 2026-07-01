const { validationResult } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const Room = require('../models/Room');
const Workspace = require('../models/Workspace');

const ensureWorkspaceOwnership = async (workspaceId, user) => {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) return { error: 'Workspace not found', status: 404 };
  if (workspace.owner.toString() !== user._id.toString() && user.role !== 'admin') {
    return { error: 'Not authorized for this workspace', status: 403 };
  }
  return { workspace };
};

// @desc    Add a room/desk to a workspace
// @route   POST /api/workspaces/:workspaceId/rooms
// @access  Private (owner, admin)
const createRoom = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { workspaceId } = req.params;
  const check = await ensureWorkspaceOwnership(workspaceId, req.user);
  if (check.error) return res.status(check.status).json({ message: check.error });

  const { name, type, capacity, pricePerHour } = req.body;
  const room = await Room.create({
    workspace: workspaceId,
    name,
    type,
    capacity,
    pricePerHour,
  });

  res.status(201).json(room);
});

// @desc    List rooms for a workspace
// @route   GET /api/workspaces/:workspaceId/rooms
// @access  Public
const getRoomsForWorkspace = asyncHandler(async (req, res) => {
  const rooms = await Room.find({ workspace: req.params.workspaceId, isActive: true });
  res.json(rooms);
});

// @desc    Update a room
// @route   PUT /api/rooms/:id
// @access  Private (owner, admin)
const updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found' });

  const check = await ensureWorkspaceOwnership(room.workspace, req.user);
  if (check.error) return res.status(check.status).json({ message: check.error });

  const fields = ['name', 'type', 'capacity', 'pricePerHour', 'isActive'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) room[field] = req.body[field];
  });

  await room.save();
  res.json(room);
});

// @desc    Delete a room
// @route   DELETE /api/rooms/:id
// @access  Private (owner, admin)
const deleteRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found' });

  const check = await ensureWorkspaceOwnership(room.workspace, req.user);
  if (check.error) return res.status(check.status).json({ message: check.error });

  await room.deleteOne();
  res.json({ message: 'Room removed' });
});

module.exports = { createRoom, getRoomsForWorkspace, updateRoom, deleteRoom };
