const fs = require('fs');
const path = require('path');

/**
 * Simple custom middleware that appends each request to a log file
 * using the fs module + a write stream. Demonstrates:
 *  - custom Express middleware (app.use)
 *  - fs module usage
 *  - Node.js Streams (fs.createWriteStream)
 */
const logsDir = path.join(__dirname, '..', '..', 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const accessLogStream = fs.createWriteStream(path.join(logsDir, 'access.log'), {
  flags: 'a', // append
});

const requestLogger = (req, res, next) => {
  const line = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - IP: ${req.ip}\n`;
  accessLogStream.write(line);
  next();
};

module.exports = requestLogger;
