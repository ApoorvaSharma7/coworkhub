const express = require('express');
const { body } = require('express-validator');
const {
  getWorkspaces,
  getWorkspaceById,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  getMyWorkspaces,
} = require('../controllers/workspaceController');
const { createRoom, getRoomsForWorkspace } = require('../controllers/roomController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

const workspaceValidation = [
  body('name').trim().notEmpty().withMessage('Workspace name is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
];

const roomValidation = [
  body('name').trim().notEmpty().withMessage('Room/desk name is required'),
  body('type').isIn(['desk', 'meeting_room']).withMessage('type must be desk or meeting_room'),
  body('capacity').isInt({ min: 1 }).withMessage('capacity must be at least 1'),
  body('pricePerHour').isFloat({ min: 0 }).withMessage('pricePerHour must be a positive number'),
];

// Public
router.get('/', getWorkspaces);

// Private (owner/admin) - must come before "/:id" to avoid route collision
router.get('/mine/list', protect, authorize('owner', 'admin'), getMyWorkspaces);

router.get('/:id', getWorkspaceById);

router.post('/', protect, authorize('owner', 'admin'), workspaceValidation, createWorkspace);
router.put('/:id', protect, authorize('owner', 'admin'), updateWorkspace);
router.delete('/:id', protect, authorize('owner', 'admin'), deleteWorkspace);

// Nested room routes: /api/workspaces/:workspaceId/rooms
router.get('/:workspaceId/rooms', getRoomsForWorkspace);
router.post('/:workspaceId/rooms', protect, authorize('owner', 'admin'), roomValidation, createRoom);

module.exports = router;
