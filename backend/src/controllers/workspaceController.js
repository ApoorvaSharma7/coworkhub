const Workspace = require('../models/Workspace');
const Room = require('../models/Room');
const catchAsync = require('../utils/catchAsync');

exports.getWorkspaces = catchAsync(async (req, res) => {
  const workspaces = await Workspace.find({ isActive: true }).populate('ownerId', 'name email');
  res.json(workspaces);
});

exports.getWorkspaceById = catchAsync(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id).populate('ownerId', 'name');
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }
  const rooms = await Room.find({ workspaceId: req.params.id });
  res.json({ workspace, rooms });
});

exports.createWorkspace = catchAsync(async (req, res) => {
  const workspace = new Workspace({ ...req.body, ownerId: req.user._id });
  const createdWorkspace = await workspace.save();
  res.status(201).json(createdWorkspace);
});

exports.updateWorkspace = catchAsync(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
  if (workspace.ownerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to update this workspace' });
  }
  Object.assign(workspace, req.body);
  const updatedWorkspace = await workspace.save();
  res.json(updatedWorkspace);
});

exports.deleteWorkspace = catchAsync(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
  if (workspace.ownerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  await workspace.deleteOne();
  await Room.deleteMany({ workspaceId: workspace._id });
  res.json({ message: 'Workspace removed' });
});

exports.getOwnerWorkspaces = catchAsync(async (req, res) => {
  const workspaces = await Workspace.find({ ownerId: req.user._id });
  res.json(workspaces);
});
