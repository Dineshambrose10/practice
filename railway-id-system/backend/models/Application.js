const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  // Application tracking
  applicationId: {
    type: String,
    unique: true,
    required: true
  },
  licensee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  stall: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Stall',
    required: true
  },
  
  // Staff details
  staffName: {
    type: String,
    required: true,
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    required: true
  },
  department: {
    type: String,
    required: true,
    trim: true
  },
  mobileNumber: {
    type: String,
    required: true,
    match: /^[6-9]\d{9}$/
  },
  aadhaarNumber: {
    type: String,
    required: true,
    match: /^\d{12}$/
  },
  
  // Location details
  stationName: {
    type: String,
    required: true
  },
  stallNumber: {
    type: String,
    required: true
  },
  platformNumber: {
    type: String,
    required: true
  },
  vendorType: {
    type: String,
    enum: ['Stall Vendor', 'Platform Vendor'],
    required: true
  },
  
  // Document uploads
  documents: {
    photograph: {
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      uploadedAt: Date
    },
    signature: {
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      uploadedAt: Date
    },
    aadhaar: {
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      uploadedAt: Date
    },
    policeVerification: {
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      validityDate: Date,
      uploadedAt: Date
    },
    medicalCertificate: {
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      validityDate: Date,
      uploadedAt: Date
    }
  },
  
  // Application status tracking
  status: {
    type: String,
    enum: ['In Progress', 'Approved', 'Rejected', 'Surrendered', 'Terminated', 'Lost', 'Expired'],
    default: 'In Progress'
  },
  
  // Processing workflow
  submittedAt: {
    type: Date,
    default: Date.now
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  reviewRemarks: {
    type: String
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  approvalRemarks: {
    type: String
  },
  
  // ID Card details (after approval)
  idCardNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  qrCode: {
    type: String
  },
  idCardPath: {
    type: String
  },
  issuedAt: {
    type: Date
  },
  expiryDate: {
    type: Date
  },
  
  // Status change tracking
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    reason: String,
    remarks: String
  }]
}, {
  timestamps: true
});

// Generate unique application ID
applicationSchema.pre('save', function(next) {
  if (!this.applicationId) {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.applicationId = `APP-${timestamp}-${random}`;
  }
  next();
});

// Generate ID card number for approved applications
applicationSchema.methods.generateIdCardNumber = function(division, stationCode) {
  if (this.status === 'Approved' && !this.idCardNumber) {
    const sequence = Math.random().toString().substring(2, 8);
    this.idCardNumber = `${division}-${stationCode}-${sequence}`;
  }
  return this.idCardNumber;
};

// Add status change to history
applicationSchema.methods.addStatusChange = function(newStatus, changedBy, reason, remarks) {
  this.statusHistory.push({
    status: newStatus,
    changedBy,
    changedAt: new Date(),
    reason,
    remarks
  });
  this.status = newStatus;
};

module.exports = mongoose.model('Application', applicationSchema);