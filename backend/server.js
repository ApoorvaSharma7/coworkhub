require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const rateLimit = require('express-rate-limit');

const connectDB = require('./src/config/db');
const requestLogger = require('./src/middleware/logger');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

// Route modules
const authRoutes = require('./src/routes/authRoutes');
const workspaceRoutes = require('./src/routes/workspaceRoutes');
const roomRoutes = require('./src/routes/roomRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const membershipRoutes = require('./src/routes/membershipRoutes');
const occupancyRoutes = require('./src/routes/occupancyRoutes');
const aiRoutes = require('./src/routes/aiRoutes');

const app = express();

// --- Security & core middleware ---
app.use(
  helmet({
    contentSecurityPolicy: false, // relaxed for the simple static frontend served below
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// express-session demo (course topic: cookie-session / express-session)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
  })
);

// Basic rate limiting on the API surface
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(morgan('dev')); // console request logging
app.use(requestLogger); // custom fs-based file logging middleware

// --- API routes (versioned: /api/v1) ---
const v1 = express.Router();
v1.use('/auth', authRoutes);
v1.use('/workspaces', workspaceRoutes);
v1.use('/rooms', roomRoutes);
v1.use('/bookings', bookingRoutes);
v1.use('/memberships', membershipRoutes);
v1.use('/occupancy', occupancyRoutes);
v1.use('/ai', aiRoutes);

app.use('/api/v1', apiLimiter, v1);
// Unversioned alias so the frontend can call /api/* directly too
app.use('/api', apiLimiter, v1);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Serve the static frontend (single-app deployment) ---
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) return next();
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// --- Error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`CoWorkHub API + frontend running on http://localhost:${PORT}`);
  });
};

// Only auto-start the server when run directly (node server.js / npm start).
// When required by test files, the caller controls the DB connection instead,
// so tests can point at an in-memory MongoDB instance.
if (require.main === module) {
  start();
}

module.exports = app;
