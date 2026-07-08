const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const { initBookingEvents } = require('./sockets/bookingEvents');

// Connect to DB immediately for Serverless (Vercel)
connectDB();

let server;

if (require.main === module) {
  server = http.createServer(app);
  const io = initBookingEvents(server);
  app.set('io', io);

  server.listen(env.port, () => {
    console.log(`CoWorkHub API + frontend running on http://localhost:${env.port}`);
  });
}

// For Vercel, export the express app. Note: WebSockets (socket.io) typically require a custom server
// which Vercel Serverless Functions don't support well, but we export the app to allow REST APIs to function.
module.exports = app;