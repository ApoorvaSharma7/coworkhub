const mongoose = require('mongoose');

/**
 * Connects to MongoDB using Mongoose.
 * Keeping this in its own module mirrors how the course covers
 * "Getting Started with MongoDB" + "Introduction to Mongoose".
 */
const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/coworkhub';
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
