const mongoose = require('mongoose');

let connectionPromise = null;
let lastConnectionError = '';

function getLastConnectionError() {
  return lastConnectionError;
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    lastConnectionError = '';
    return true;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    lastConnectionError = 'MONGO_URI is not set in environment variables.';
    console.warn(lastConnectionError);
    return false;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 5000 })
      .then((conn) => {
        lastConnectionError = '';
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return true;
      })
      .catch((error) => {
        lastConnectionError = error.message;
        console.error('MongoDB connection error:', error.message);
        connectionPromise = null;
        return false;
      });
  }

  return connectionPromise;
}

module.exports = connectDB;
module.exports.getLastConnectionError = getLastConnectionError;
