const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// MongoDB connection
let mongoConnected = false;

async function connectMongoWithRetry() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('❌ MONGO_URI missing in .env');
    mongoConnected = false;
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000
    });
    mongoConnected = true;
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    mongoConnected = false;
    console.error('❌ MongoDB connection error:', err.message || err);
    // Keep server alive for static pages/admin login; retry in background.
    setTimeout(connectMongoWithRetry, 6000);
  }
}

mongoose.connection.on('connected', () => {
  mongoConnected = true;
});
mongoose.connection.on('disconnected', () => {
  mongoConnected = false;
});

connectMongoWithRetry();

// Health check route
app.get('/', (req, res) => {
  res.send('KisanSetu Backend is working!');
});

app.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    mongoConnected
  });
});

function requireMongo(req, res, next) {
  if (mongoConnected) return next();
  return res.status(503).json({ error: 'Database unavailable. Please try again in a moment.' });
}

const wageRoutes = require('./Routes/wages');
const weatherRoutes = require('./Routes/weather');
const farmingRoutes = require('./Routes/farming');
const locationRoutes = require('./Routes/locations');
const adminRoutes = require('./Routes/admin');
const userRoutes = require('./Routes/user');
const faceRoutes = require('./Routes/face');
const notificationRoutes = require('./Routes/notifications');
const auditRoutes = require('./Routes/audit');

app.use('/api/wages', requireMongo, wageRoutes);
app.use('/api/weather', requireMongo, weatherRoutes);
app.use('/api/farming', requireMongo, farmingRoutes);
app.use('/api/locations', requireMongo, locationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', requireMongo, userRoutes);
app.use('/api/face', faceRoutes);
app.use('/api/notifications', requireMongo, notificationRoutes);
app.use('/api/audit', requireMongo, auditRoutes);

// Fallback error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
