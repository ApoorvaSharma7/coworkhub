const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const workspaceRoutes = require('./workspaceRoutes');
const roomRoutes = require('./roomRoutes');
const bookingRoutes = require('./bookingRoutes');
const occupancyRoutes = require('./occupancyRoutes');
const membershipRoutes = require('./membershipRoutes');

router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/rooms', roomRoutes);
router.use('/bookings', bookingRoutes);
router.use('/occupancy', occupancyRoutes);
router.use('/memberships', membershipRoutes);

module.exports = router;
