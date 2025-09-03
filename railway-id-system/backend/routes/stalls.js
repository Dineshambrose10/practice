const express = require('express');
const { body, validationResult } = require('express-validator');
const Stall = require('../models/Stall');
const Station = require('../models/Station');
const User = require('../models/User');
const Application = require('../models/Application');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/stalls
// @desc    Get stalls (filtered by role)
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = { isActive: true };
    
    // Licensees can only see their own stalls
    if (req.user.role === 'licensee') {
      query.licensee = req.user.id;
    }

    const stalls = await Stall.find(query)
      .populate('station', 'name code division')
      .populate('licensee', 'username email licenseNumber')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: stalls.length,
      data: stalls
    });

  } catch (error) {
    console.error('Fetch stalls error:', error);
    res.status(500).json({ message: 'Server error fetching stalls' });
  }
});

// @route   GET /api/stalls/:id
// @desc    Get specific stall with staff count
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const stall = await Stall.findById(req.params.id)
      .populate('station', 'name code division platforms')
      .populate('licensee', 'username email licenseNumber contractStatus');

    if (!stall) {
      return res.status(404).json({ message: 'Stall not found' });
    }

    // Check ownership for licensees
    if (req.user.role === 'licensee' && stall.licensee._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get current staff counts from applications
    const stallVendorCount = await Application.countDocuments({
      stall: stall._id,
      vendorType: 'Stall Vendor',
      status: 'Approved'
    });

    const platformVendorCount = await Application.countDocuments({
      stall: stall._id,
      vendorType: 'Platform Vendor',
      status: 'Approved'
    });

    // Update current counts
    stall.currentStallVendors = stallVendorCount;
    stall.currentPlatformVendors = platformVendorCount;
    await stall.save();

    res.json({
      success: true,
      data: {
        ...stall.toObject(),
        availableStallVendorSlots: stall.maxStallVendors - stallVendorCount,
        availablePlatformVendorSlots: stall.maxPlatformVendors - platformVendorCount
      }
    });

  } catch (error) {
    console.error('Fetch stall error:', error);
    res.status(500).json({ message: 'Server error fetching stall' });
  }
});

// @route   POST /api/stalls
// @desc    Create new stall
// @access  Private (Ch.OS only)
router.post('/', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('number').trim().notEmpty().withMessage('Stall number is required'),
  body('station').isMongoId().withMessage('Valid station ID is required'),
  body('platform').trim().notEmpty().withMessage('Platform is required'),
  body('licensee').isMongoId().withMessage('Valid licensee ID is required'),
  body('stallType').isIn(['food', 'beverage', 'newspaper', 'general', 'other']).withMessage('Invalid stall type'),
  body('maxStallVendors').optional().isInt({ min: 1, max: 10 }).withMessage('Max stall vendors must be 1-10'),
  body('maxPlatformVendors').optional().isInt({ min: 1, max: 10 }).withMessage('Max platform vendors must be 1-10')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { number, station, platform, licensee, stallType, maxStallVendors, maxPlatformVendors } = req.body;

    // Verify station exists
    const stationDoc = await Station.findById(station);
    if (!stationDoc) {
      return res.status(400).json({ message: 'Station not found' });
    }

    // Verify licensee exists and is active
    const licenseeDoc = await User.findOne({ 
      _id: licensee, 
      role: 'licensee',
      isActive: true 
    });
    if (!licenseeDoc) {
      return res.status(400).json({ message: 'Licensee not found or inactive' });
    }

    // Check if stall number already exists at this station
    const existingStall = await Stall.findOne({ 
      number, 
      station,
      isActive: true 
    });

    if (existingStall) {
      return res.status(400).json({ message: 'Stall number already exists at this station' });
    }

    // Verify platform exists at station
    const platformExists = stationDoc.platforms.some(p => p.number === platform);
    if (!platformExists) {
      return res.status(400).json({ message: 'Platform not found at this station' });
    }

    const stall = new Stall({
      number,
      station,
      platform,
      licensee,
      stallType,
      maxStallVendors: maxStallVendors || 4,
      maxPlatformVendors: maxPlatformVendors || 4
    });

    await stall.save();

    // Populate for response
    await stall.populate([
      { path: 'station', select: 'name code division' },
      { path: 'licensee', select: 'username email licenseNumber' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Stall created successfully',
      data: stall
    });

  } catch (error) {
    console.error('Create stall error:', error);
    res.status(500).json({ message: 'Server error creating stall' });
  }
});

// @route   PUT /api/stalls/:id
// @desc    Update stall
// @access  Private (Ch.OS only)
router.put('/:id', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('number').optional().trim().notEmpty().withMessage('Stall number cannot be empty'),
  body('platform').optional().trim().notEmpty().withMessage('Platform cannot be empty'),
  body('stallType').optional().isIn(['food', 'beverage', 'newspaper', 'general', 'other']).withMessage('Invalid stall type'),
  body('maxStallVendors').optional().isInt({ min: 1, max: 10 }).withMessage('Max stall vendors must be 1-10'),
  body('maxPlatformVendors').optional().isInt({ min: 1, max: 10 }).withMessage('Max platform vendors must be 1-10')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const stall = await Stall.findById(req.params.id);

    if (!stall) {
      return res.status(404).json({ message: 'Stall not found' });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      stall[key] = req.body[key];
    });

    await stall.save();

    // Populate for response
    await stall.populate([
      { path: 'station', select: 'name code division' },
      { path: 'licensee', select: 'username email licenseNumber' }
    ]);

    res.json({
      success: true,
      message: 'Stall updated successfully',
      data: stall
    });

  } catch (error) {
    console.error('Update stall error:', error);
    res.status(500).json({ message: 'Server error updating stall' });
  }
});

// @route   DELETE /api/stalls/:id
// @desc    Deactivate stall
// @access  Private (Ch.OS only)
router.delete('/:id', authenticateToken, authorizeRole('ch_os'), async (req, res) => {
  try {
    const stall = await Stall.findById(req.params.id);

    if (!stall) {
      return res.status(404).json({ message: 'Stall not found' });
    }

    stall.isActive = false;
    await stall.save();

    res.json({
      success: true,
      message: 'Stall deactivated successfully'
    });

  } catch (error) {
    console.error('Deactivate stall error:', error);
    res.status(500).json({ message: 'Server error deactivating stall' });
  }
});

// @route   GET /api/stalls/:id/staff-count
// @desc    Get current staff count for a stall
// @access  Private
router.get('/:id/staff-count', authenticateToken, async (req, res) => {
  try {
    const stall = await Stall.findById(req.params.id);

    if (!stall) {
      return res.status(404).json({ message: 'Stall not found' });
    }

    // Check ownership for licensees
    if (req.user.role === 'licensee' && stall.licensee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const stallVendorCount = await Application.countDocuments({
      stall: stall._id,
      vendorType: 'Stall Vendor',
      status: 'Approved'
    });

    const platformVendorCount = await Application.countDocuments({
      stall: stall._id,
      vendorType: 'Platform Vendor',
      status: 'Approved'
    });

    res.json({
      success: true,
      data: {
        stallId: stall._id,
        currentStallVendors: stallVendorCount,
        maxStallVendors: stall.maxStallVendors,
        availableStallVendorSlots: stall.maxStallVendors - stallVendorCount,
        currentPlatformVendors: platformVendorCount,
        maxPlatformVendors: stall.maxPlatformVendors,
        availablePlatformVendorSlots: stall.maxPlatformVendors - platformVendorCount
      }
    });

  } catch (error) {
    console.error('Fetch staff count error:', error);
    res.status(500).json({ message: 'Server error fetching staff count' });
  }
});

module.exports = router;