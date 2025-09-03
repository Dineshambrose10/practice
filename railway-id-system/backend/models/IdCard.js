const mongoose = require('mongoose');

const idCardSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true,
    unique: true
  },
  cardNumber: {
    type: String,
    required: true,
    unique: true
  },
  qrCode: {
    type: String,
    required: true
  },
  qrCodeData: {
    type: String,
    required: true
  },
  cardPdfPath: {
    type: String,
    required: true
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  issuedAt: {
    type: Date,
    default: Date.now
  },
  expiryDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Active', 'Surrendered', 'Terminated', 'Lost', 'Expired'],
    default: 'Active'
  },
  statusChangedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  statusChangedAt: {
    type: Date
  },
  statusReason: {
    type: String
  },
  statusRemarks: {
    type: String
  }
}, {
  timestamps: true
});

// Method to check if card is expired
idCardSchema.methods.isExpired = function() {
  return new Date() > this.expiryDate;
};

// Method to update card status
idCardSchema.methods.updateStatus = function(newStatus, changedBy, reason, remarks) {
  this.status = newStatus;
  this.statusChangedBy = changedBy;
  this.statusChangedAt = new Date();
  this.statusReason = reason;
  this.statusRemarks = remarks;
};

module.exports = mongoose.model('IdCard', idCardSchema);