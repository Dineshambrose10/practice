const mongoose = require('mongoose');

const stallSchema = new mongoose.Schema({
  number: {
    type: String,
    required: true,
    trim: true
  },
  station: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station',
    required: true
  },
  platform: {
    type: String,
    required: true
  },
  licensee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  stallType: {
    type: String,
    enum: ['food', 'beverage', 'newspaper', 'general', 'other'],
    required: true
  },
  maxStallVendors: {
    type: Number,
    default: 4,
    min: 1,
    max: 10
  },
  maxPlatformVendors: {
    type: Number,
    default: 4,
    min: 1,
    max: 10
  },
  currentStallVendors: {
    type: Number,
    default: 0
  },
  currentPlatformVendors: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index to ensure unique stall number per station
stallSchema.index({ number: 1, station: 1 }, { unique: true });

module.exports = mongoose.model('Stall', stallSchema);