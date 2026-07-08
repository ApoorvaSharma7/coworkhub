const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe, logoutUser } = require('../../controllers/authController');
const { protect } = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const { registerSchema, loginSchema } = require('../../validations/authValidation');

router.post('/register', validate(registerSchema), registerUser);
router.post('/login', validate(loginSchema), loginUser);
router.get('/me', protect, getMe);
router.post('/logout', logoutUser);

module.exports = router;
