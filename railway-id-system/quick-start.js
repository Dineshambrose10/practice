// Quick start script for Railway ID System
console.log('🚂 Starting Railway ID Card Management System...\n');

// Check if MongoDB is running
const { exec } = require('child_process');
const mongoose = require('mongoose');

const checkMongoDB = () => {
  return new Promise((resolve, reject) => {
    mongoose.connect('mongodb://localhost:27017/railway-id-system', {
      serverSelectionTimeoutMS: 5000
    })
    .then(() => {
      console.log('✅ MongoDB connection successful');
      mongoose.connection.close();
      resolve();
    })
    .catch((err) => {
      console.log('❌ MongoDB not running. Starting MongoDB...');
      
      exec('mongod --dbpath /tmp/mongodb-data --fork --logpath /tmp/mongodb.log', (error, stdout, stderr) => {
        if (error) {
          console.error('Error starting MongoDB:', error.message);
          reject(error);
        } else {
          console.log('✅ MongoDB started');
          setTimeout(resolve, 2000); // Wait 2 seconds for MongoDB to be ready
        }
      });
    });
  });
};

const startServer = async () => {
  try {
    await checkMongoDB();
    
    console.log('🌱 Seeding database...');
    require('./backend/seeds/seedData');
    
    setTimeout(() => {
      console.log('🚀 Starting server...');
      require('./start-demo');
    }, 3000);
    
  } catch (error) {
    console.error('❌ Startup failed:', error.message);
    console.log('\n📋 Manual startup instructions:');
    console.log('1. Start MongoDB: mongod --dbpath /tmp/mongodb-data --fork --logpath /tmp/mongodb.log');
    console.log('2. Seed database: npm run seed');
    console.log('3. Start server: npm run demo');
  }
};

startServer();