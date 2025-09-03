#!/usr/bin/env node

// Simple Railway ID System Startup
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

console.log('🚂 Railway ID Card Management System');
console.log('=====================================');

// Basic middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5000', 'http://127.0.0.1:5000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'frontend/public')));
app.use('/uploads', express.static(path.join(__dirname, 'backend/uploads')));

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/railway-id-system')
  .then(() => {
    console.log('✅ MongoDB Connected');
  })
  .catch(err => {
    console.error('❌ MongoDB Connection Error:', err.message);
    console.log('💡 Make sure MongoDB is running:');
    console.log('   mongod --dbpath /tmp/mongodb-data --fork --logpath /tmp/mongodb.log');
  });

// Test endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'Railway ID System is running'
  });
});

// Auth routes
try {
  app.use('/api/auth', require('./backend/routes/auth'));
  app.use('/api/users', require('./backend/routes/users'));
  app.use('/api/stations', require('./backend/routes/stations'));
  app.use('/api/stalls', require('./backend/routes/stalls'));
  app.use('/api/applications', require('./backend/routes/applications'));
  app.use('/api/id-cards', require('./backend/routes/idCards'));
  app.use('/verify', require('./backend/routes/verification'));
  console.log('✅ Routes loaded successfully');
} catch (error) {
  console.error('❌ Error loading routes:', error.message);
}

// Frontend routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/public/index.html'));
});

app.get('/verify/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/public/verify.html'));
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    res.status(404).json({ message: 'API route not found' });
  } else {
    res.sendFile(path.join(__dirname, 'frontend/public/index.html'));
  }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🌐 Access the application at: http://localhost:${PORT}`);
  console.log(`\n📝 Test Credentials:`);
  console.log(`Ch.OS: username=chos_admin, password=password123`);
  console.log(`ACM: username=acm_admin, password=password123`);
  console.log(`Licensee 1: username=licensee001, password=password123`);
  console.log(`Licensee 2: username=licensee002, password=password123`);
  console.log(`\n🔍 MongoDB Compass Connection: mongodb://localhost:27017/railway-id-system`);
});