const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { HTTP_STATUS, ROLES } = require('../constants');

const normalizeEmail = (email = '') => email.trim().toLowerCase();

const buildAuthPayload = (user) => ({
  token: generateToken(user._id, user.role),
  user: {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  },
});

const registerUser = async ({ name, email, password, role, phone }) => {
  const normalizedEmail = normalizeEmail(email);
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    const error = new Error('Email already registered');
    error.statusCode = HTTP_STATUS.BAD_REQUEST;
    throw error;
  }

  const safeRole = role === ROLES.OWNER ? ROLES.OWNER : ROLES.USER;
  const user = await User.create({ name, email: normalizedEmail, password, role: safeRole, phone });

  return buildAuthPayload(user);
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    const error = new Error('Invalid email or password');
    error.statusCode = HTTP_STATUS.UNAUTHORIZED;
    throw error;
  }

  return buildAuthPayload(user);
};

const getProfile = async (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  createdAt: user.createdAt,
});

module.exports = {
  registerUser,
  loginUser,
  getProfile,
};
