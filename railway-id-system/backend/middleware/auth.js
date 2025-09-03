const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Check if licensee contract is valid
    if (user.role === 'licensee' && !user.isContractValid()) {
      return res.status(401).json({ message: 'Contract expired or terminated' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

// Check user role
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required role: ${roles.join(' or ')}` 
      });
    }

    next();
  };
};

// Check if licensee owns the resource
const checkLicenseeOwnership = async (req, res, next) => {
  try {
    if (req.user.role !== 'licensee') {
      return next(); // Non-licensees can access any resource they're authorized for
    }

    // Add ownership checks based on resource type
    // This will be expanded in route handlers
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Server error during ownership check' });
  }
};

module.exports = {
  authenticateToken,
  authorizeRole,
  checkLicenseeOwnership
};