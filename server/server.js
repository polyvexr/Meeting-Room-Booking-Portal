const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { getLastConnectionError } = require('./config/db');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const buildingRoutes = require('./routes/buildingRoutes');
const floorRoutes = require('./routes/floorRoutes');
const roomRoutes = require('./routes/roomRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const VERCEL_ORIGIN = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';

// Basic CORS headers for frontend-backend communication.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const hostOriginHttps = req.headers.host ? `https://${req.headers.host}` : '';
  const hostOriginHttp = req.headers.host ? `http://${req.headers.host}` : '';
  if (
    origin &&
    (origin === CLIENT_URL ||
      origin === hostOriginHttps ||
      origin === hostOriginHttp ||
      (VERCEL_ORIGIN && origin === VERCEL_ORIGIN))
  ) {
    res.header('Access-Control-Allow-Origin', origin);
  } else {
    res.header('Access-Control-Allow-Origin', CLIENT_URL);
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

// Ensure MongoDB is connected before handling API requests instead of buffering for 10s.
app.use('/api', async (req, res, next) => {
  const connected = await connectDB();
  if (!connected && req.path !== '/health') {
    return res.status(503).json({
      message:
        getLastConnectionError() ||
        'Database connection unavailable. Check MONGO_URI and MongoDB Atlas IP Access List.',
    });
  }
  next();
});

app.get('/api/health', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const database = dbStates[mongoose.connection.readyState] || 'unknown';
  const dbError = getLastConnectionError();

  res.status(200).json({
    status: 'ok',
    message: 'Meeting Room Booking Portal API is running',
    database,
    ...(database !== 'connected' && dbError ? { databaseError: dbError } : {}),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/buildings', buildingRoutes);
app.use('/api/floors', floorRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
