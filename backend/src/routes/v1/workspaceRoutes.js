const express = require('express');
const router = express.Router();
const { getWorkspaces, getWorkspaceById, createWorkspace, updateWorkspace, deleteWorkspace, getOwnerWorkspaces } = require('../../controllers/workspaceController');
const { protect } = require('../../middlewares/auth');
const authorize = require('../../middlewares/role');

router.route('/')
  .get(getWorkspaces)
  .post(protect, authorize('owner'), createWorkspace);

router.get('/owner', protect, authorize('owner'), getOwnerWorkspaces);

router.route('/:id')
  .get(getWorkspaceById)
  .put(protect, authorize('owner'), updateWorkspace)
  .delete(protect, authorize('owner'), deleteWorkspace);

module.exports = router;
