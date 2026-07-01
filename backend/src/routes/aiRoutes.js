const express = require('express');
const { recommendWorkspace } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/recommend', protect, recommendWorkspace);

module.exports = router;
