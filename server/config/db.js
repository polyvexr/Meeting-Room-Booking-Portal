const mongoose = require('mongoose');

let connectionPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn('MONGO_URI is not set. Skipping MongoDB connection.');
    return false;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri)
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return true;
      })
      .catch((error) => {
        console.error('MongoDB connection error:', error.message);
        connectionPromise = null;
        return false;
      });
  }

  return connectionPromise;
}

module.exports = connectDB;
