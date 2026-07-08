const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const apiRoutes = require('./routes/v1');
const requestLogger = require('./middlewares/logger');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: env.clientOrigin === '*' ? true : env.clientOrigin,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  session({
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(morgan('dev'));
app.use(requestLogger);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1', apiLimiter, apiRoutes);
app.use('/api', apiLimiter, apiRoutes);

const frontendPath = path.join(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendPath));

// Clean URL routes
app.get('/login', (req, res) => res.sendFile(path.join(frontendPath, 'pages/auth/login.html')));
app.get('/signup', (req, res) => res.sendFile(path.join(frontendPath, 'pages/auth/register.html')));
app.get('/explore', (req, res) => res.sendFile(path.join(frontendPath, 'pages/workspaces/explore.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(frontendPath, 'pages/user/dashboard.html')));
app.get('/owner-dashboard', (req, res) => res.sendFile(path.join(frontendPath, 'pages/owner/owner-dashboard.html')));
app.get('/manage-spaces', (req, res) => res.sendFile(path.join(frontendPath, 'pages/owner/manage-spaces.html')));
app.get('/workspace', (req, res) => res.sendFile(path.join(frontendPath, 'pages/workspaces/workspace-detail.html')));
app.get('/memberships', (req, res) => res.sendFile(path.join(frontendPath, 'pages/workspaces/memberships.html')));
app.get('/checkout', (req, res) => res.sendFile(path.join(frontendPath, 'pages/user/checkout.html')));
app.get('/success', (req, res) => res.sendFile(path.join(frontendPath, 'pages/user/success.html')));

app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) return next();
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
