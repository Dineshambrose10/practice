require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Station = require('../models/Station');
const Stall = require('../models/Stall');

const connectDB = require('../config/database');

const seedData = async () => {
  try {
    await connectDB();
    
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Station.deleteMany({});
    await Stall.deleteMany({});
    
    console.log('Creating users...');
    
    // Create Ch.OS user
    const chosUser = new User({
      username: 'chos_admin',
      email: 'chos@railway.gov.in',
      password: 'password123',
      role: 'ch_os'
    });
    await chosUser.save();
    
    // Create ACM user
    const acmUser = new User({
      username: 'acm_admin',
      email: 'acm@railway.gov.in',
      password: 'password123',
      role: 'acm'
    });
    await acmUser.save();
    
    // Create sample licensees
    const licensee1 = new User({
      username: 'licensee001',
      email: 'licensee1@example.com',
      password: 'password123',
      role: 'licensee',
      licenseNumber: 'LIC001',
      contractStartDate: new Date('2024-01-01'),
      contractEndDate: new Date('2025-12-31'),
      contractStatus: 'active'
    });
    await licensee1.save();
    
    const licensee2 = new User({
      username: 'licensee002',
      email: 'licensee2@example.com',
      password: 'password123',
      role: 'licensee',
      licenseNumber: 'LIC002',
      contractStartDate: new Date('2024-01-01'),
      contractEndDate: new Date('2025-12-31'),
      contractStatus: 'active'
    });
    await licensee2.save();
    
    console.log('Creating stations...');
    
    // Create sample stations
    const station1 = new Station({
      name: 'New Delhi Railway Station',
      code: 'NDLS',
      division: 'Northern Railway',
      platforms: [
        { number: '1', name: 'Platform 1' },
        { number: '2', name: 'Platform 2' },
        { number: '3', name: 'Platform 3' },
        { number: '4', name: 'Platform 4' }
      ]
    });
    await station1.save();
    
    const station2 = new Station({
      name: 'Mumbai Central',
      code: 'BCT',
      division: 'Western Railway',
      platforms: [
        { number: '1', name: 'Platform 1' },
        { number: '2', name: 'Platform 2' },
        { number: '3', name: 'Platform 3' }
      ]
    });
    await station2.save();
    
    console.log('Creating stalls...');
    
    // Create sample stalls
    const stall1 = new Stall({
      number: 'S001',
      station: station1._id,
      platform: '1',
      licensee: licensee1._id,
      stallType: 'food',
      maxStallVendors: 4,
      maxPlatformVendors: 4
    });
    await stall1.save();
    
    const stall2 = new Stall({
      number: 'S002',
      station: station1._id,
      platform: '2',
      licensee: licensee1._id,
      stallType: 'beverage',
      maxStallVendors: 3,
      maxPlatformVendors: 3
    });
    await stall2.save();
    
    const stall3 = new Stall({
      number: 'S001',
      station: station2._id,
      platform: '1',
      licensee: licensee2._id,
      stallType: 'newspaper',
      maxStallVendors: 2,
      maxPlatformVendors: 2
    });
    await stall3.save();
    
    console.log('Seed data created successfully!');
    console.log('\nTest Credentials:');
    console.log('Ch.OS: username=chos_admin, password=password123');
    console.log('ACM: username=acm_admin, password=password123');
    console.log('Licensee 1: username=licensee001, password=password123');
    console.log('Licensee 2: username=licensee002, password=password123');
    
    process.exit(0);
    
  } catch (error) {
    console.error('Seed data error:', error);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;