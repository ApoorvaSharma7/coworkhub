const { validationResult } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const Workspace = require('../models/Workspace');
const Room = require('../models/Room');

// @desc    List/search workspaces (paginated)
// @route   GET /api/workspaces?search=&page=&limit=
// @access  Public
const getWorkspaces = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 9, 50);
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { location: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  const [workspaces, total] = await Promise.all([
    Workspace.find(filter)
      .populate('owner', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Workspace.countDocuments(filter),
  ]);

  res.json({
    data: workspaces,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      limit,
    },
  });
});

// @desc    Get single workspace + its rooms
// @route   GET /api/workspaces/:id
// @access  Public
const getWorkspaceById = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id).populate('owner', 'name email');
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }
  const rooms = await Room.find({ workspace: workspace._id, isActive: true });
  res.json({ workspace, rooms });
});

// @desc    Create a workspace
// @route   POST /api/workspaces
// @access  Private (owner, admin)
const createWorkspace = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description, location, amenities, coverImage } = req.body;

  const workspace = await Workspace.create({
    name,
    description,
    location,
    amenities,
    coverImage,
    owner: req.user._id,
  });

  res.status(201).json(workspace);
});

// @desc    Update a workspace (only its owner or an admin)
// @route   PUT /api/workspaces/:id
// @access  Private (owner, admin)
const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (workspace.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to modify this workspace' });
  }

  const fields = ['name', 'description', 'location', 'amenities', 'coverImage', 'isActive'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) workspace[field] = req.body[field];
  });

  await workspace.save();
  res.json(workspace);
});

// @desc    Delete a workspace
// @route   DELETE /api/workspaces/:id
// @access  Private (owner, admin)
const deleteWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (workspace.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this workspace' });
  }

  await Room.deleteMany({ workspace: workspace._id });
  await workspace.deleteOne();

  res.json({ message: 'Workspace removed' });
});

// @desc    Get workspaces owned by the logged-in owner
// @route   GET /api/workspaces/mine/list
// @access  Private (owner, admin)
const getMyWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await Workspace.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(workspaces);
});

module.exports = {
  getWorkspaces,
  getWorkspaceById,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  getMyWorkspaces,
};
