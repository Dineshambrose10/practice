const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Application = require('../models/Application');
const IdCard = require('../models/IdCard');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/licensees
// @desc    Get all licensees (Ch.OS only)
// @access  Private (Ch.OS)
router.get('/licensees', authenticateToken, authorizeRole('ch_os'), async (req, res) => {
  try {
    const licensees = await User.find({ role: 'licensee' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: licensees.length,
      data: licensees
    });

  } catch (error) {
    console.error('Fetch licensees error:', error);
    res.status(500).json({ message: 'Server error fetching licensees' });
  }
});

// @route   GET /api/users/licensee/:id
// @desc    Get specific licensee details with stalls
// @access  Private (Ch.OS)
router.get('/licensee/:id', authenticateToken, authorizeRole('ch_os'), async (req, res) => {
  try {
    const licensee = await User.findOne({ 
      _id: req.params.id, 
      role: 'licensee' 
    }).select('-password');

    if (!licensee) {
      return res.status(404).json({ message: 'Licensee not found' });
    }

    // Get stalls for this licensee
    const Stall = require('../models/Stall');
    const stalls = await Stall.find({ licensee: licensee._id })
      .populate('station', 'name code')
      .sort({ createdAt: -1 });

    // Get active applications count
    const activeApplications = await Application.countDocuments({
      licensee: licensee._id,
      status: { $in: ['In Progress', 'Approved'] }
    });

    res.json({
      success: true,
      data: {
        licensee,
        stalls,
        activeApplications
      }
    });

  } catch (error) {
    console.error('Fetch licensee details error:', error);
    res.status(500).json({ message: 'Server error fetching licensee details' });
  }
});

// @route   PUT /api/users/licensee/:id/block
// @desc    Block/Unblock a licensee
// @access  Private (Ch.OS)
router.put('/licensee/:id/block', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('action').isIn(['block', 'unblock']).withMessage('Action must be block or unblock'),
  body('reason').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { action, reason } = req.body;
    const licensee = await User.findOne({ 
      _id: req.params.id, 
      role: 'licensee' 
    });

    if (!licensee) {
      return res.status(404).json({ message: 'Licensee not found' });
    }

    if (action === 'block') {
      licensee.isActive = false;
      licensee.blockedBy = req.user.id;
      licensee.blockedAt = new Date();
      licensee.blockReason = reason || 'Blocked by Ch.OS';
      licensee.contractStatus = 'terminated';

      // Terminate all active ID cards for this licensee
      const activeApplications = await Application.find({
        licensee: licensee._id,
        status: 'Approved'
      });

      for (const application of activeApplications) {
        application.addStatusChange('Terminated', req.user.id, 'Licensee blocked', reason);
        await application.save();

        // Update ID card status if exists
        const idCard = await IdCard.findOne({ application: application._id });
        if (idCard) {
          idCard.updateStatus('Terminated', req.user.id, 'Licensee blocked', reason);
          await idCard.save();
        }
      }

    } else {
      licensee.isActive = true;
      licensee.blockedBy = undefined;
      licensee.blockedAt = undefined;
      licensee.blockReason = undefined;
      licensee.contractStatus = 'active';
    }

    await licensee.save();

    res.json({
      success: true,
      message: `Licensee ${action}ed successfully`,
      data: {
        id: licensee._id,
        username: licensee.username,
        isActive: licensee.isActive,
        contractStatus: licensee.contractStatus
      }
    });

  } catch (error) {
    console.error('Block/Unblock licensee error:', error);
    res.status(500).json({ message: 'Server error updating licensee status' });
  }
});

// @route   PUT /api/users/licensee/:id/contract
// @desc    Update licensee contract details
// @access  Private (Ch.OS)
router.put('/licensee/:id/contract', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('contractStartDate').isISO8601().withMessage('Valid start date required'),
  body('contractEndDate').isISO8601().withMessage('Valid end date required'),
  body('contractStatus').isIn(['active', 'expired', 'terminated']).withMessage('Invalid contract status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { contractStartDate, contractEndDate, contractStatus } = req.body;
    
    const licensee = await User.findOne({ 
      _id: req.params.id, 
      role: 'licensee' 
    });

    if (!licensee) {
      return res.status(404).json({ message: 'Licensee not found' });
    }

    licensee.contractStartDate = new Date(contractStartDate);
    licensee.contractEndDate = new Date(contractEndDate);
    licensee.contractStatus = contractStatus;

    // If contract is terminated or expired, block the user
    if (contractStatus !== 'active') {
      licensee.isActive = false;
      licensee.blockedBy = req.user.id;
      licensee.blockedAt = new Date();
      licensee.blockReason = `Contract ${contractStatus}`;
    }

    await licensee.save();

    res.json({
      success: true,
      message: 'Contract updated successfully',
      data: {
        id: licensee._id,
        contractStartDate: licensee.contractStartDate,
        contractEndDate: licensee.contractEndDate,
        contractStatus: licensee.contractStatus,
        isActive: licensee.isActive
      }
    });

  } catch (error) {
    console.error('Update contract error:', error);
    res.status(500).json({ message: 'Server error updating contract' });
  }
});

// @route   GET /api/users/profile
// @desc    Get user profile with additional details
// @access  Private
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    let additionalData = {};

    if (user.role === 'licensee') {
      // Get stalls for licensee
      const Stall = require('../models/Stall');
      const stalls = await Stall.find({ licensee: user._id })
        .populate('station', 'name code')
        .sort({ createdAt: -1 });

      // Get application statistics
      const applications = await Application.aggregate([
        { $match: { licensee: user._id } },
        { $group: { 
          _id: '$status', 
          count: { $sum: 1 } 
        }}
      ]);

      additionalData = {
        stalls,
        applicationStats: applications.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {})
      };
    }

    res.json({
      success: true,
      data: {
        user,
        ...additionalData
      }
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

module.exports = router;