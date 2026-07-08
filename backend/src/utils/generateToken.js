const jwt = require('jsonwebtoken');
const env = require('../config/env');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, env.jwtSecret, { expiresIn: '30d' });
};

module.exports = generateToken;
