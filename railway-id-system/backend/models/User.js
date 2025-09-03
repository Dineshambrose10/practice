const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['licensee', 'ch_os', 'acm'],
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // For licensee role
  licenseNumber: {
    type: String,
    sparse: true
  },
  contractStartDate: {
    type: Date
  },
  contractEndDate: {
    type: Date
  },
  contractStatus: {
    type: String,
    enum: ['active', 'expired', 'terminated'],
    default: 'active'
  },
  blockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  blockedAt: {
    type: Date
  },
  blockReason: {
    type: String
  }
}, {
  timestamps: true
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to check if contract is valid
userSchema.methods.isContractValid = function() {
  if (this.role !== 'licensee') return true;
  
  const now = new Date();
  return this.contractStatus === 'active' && 
         this.contractEndDate && 
         this.contractEndDate > now;
};

module.exports = mongoose.model('User', userSchema);