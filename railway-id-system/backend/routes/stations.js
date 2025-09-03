const express = require('express');
const { body, validationResult } = require('express-validator');
const Station = require('../models/Station');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/stations
// @desc    Get all stations
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const stations = await Station.find({ isActive: true })
      .sort({ name: 1 });

    res.json({
      success: true,
      count: stations.length,
      data: stations
    });

  } catch (error) {
    console.error('Fetch stations error:', error);
    res.status(500).json({ message: 'Server error fetching stations' });
  }
});

// @route   GET /api/stations/:id
// @desc    Get specific station
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);

    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    res.json({
      success: true,
      data: station
    });

  } catch (error) {
    console.error('Fetch station error:', error);
    res.status(500).json({ message: 'Server error fetching station' });
  }
});

// @route   POST /api/stations
// @desc    Create new station
// @access  Private (Ch.OS only)
router.post('/', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('name').trim().notEmpty().withMessage('Station name is required'),
  body('code').trim().notEmpty().isLength({ min: 2, max: 10 }).withMessage('Station code must be 2-10 characters'),
  body('division').trim().notEmpty().withMessage('Division is required'),
  body('platforms').isArray({ min: 1 }).withMessage('At least one platform is required'),
  body('platforms.*.number').trim().notEmpty().withMessage('Platform number is required'),
  body('platforms.*.name').trim().notEmpty().withMessage('Platform name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, code, division, platforms } = req.body;

    // Check if station code already exists
    const existingStation = await Station.findOne({ 
      code: code.toUpperCase() 
    });

    if (existingStation) {
      return res.status(400).json({ message: 'Station code already exists' });
    }

    const station = new Station({
      name,
      code: code.toUpperCase(),
      division,
      platforms
    });

    await station.save();

    res.status(201).json({
      success: true,
      message: 'Station created successfully',
      data: station
    });

  } catch (error) {
    console.error('Create station error:', error);
    res.status(500).json({ message: 'Server error creating station' });
  }
});

// @route   PUT /api/stations/:id
// @desc    Update station
// @access  Private (Ch.OS only)
router.put('/:id', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('name').optional().trim().notEmpty().withMessage('Station name cannot be empty'),
  body('code').optional().trim().isLength({ min: 2, max: 10 }).withMessage('Station code must be 2-10 characters'),
  body('division').optional().trim().notEmpty().withMessage('Division cannot be empty'),
  body('platforms').optional().isArray({ min: 1 }).withMessage('At least one platform is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const station = await Station.findById(req.params.id);

    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (key === 'code') {
        station[key] = req.body[key].toUpperCase();
      } else {
        station[key] = req.body[key];
      }
    });

    await station.save();

    res.json({
      success: true,
      message: 'Station updated successfully',
      data: station
    });

  } catch (error) {
    console.error('Update station error:', error);
    res.status(500).json({ message: 'Server error updating station' });
  }
});

// @route   DELETE /api/stations/:id
// @desc    Deactivate station
// @access  Private (Ch.OS only)
router.delete('/:id', authenticateToken, authorizeRole('ch_os'), async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);

    if (!station) {
      return res.status(404).json({ message: 'Station not found' });
    }

    station.isActive = false;
    await station.save();

    res.json({
      success: true,
      message: 'Station deactivated successfully'
    });

  } catch (error) {
    console.error('Deactivate station error:', error);
    res.status(500).json({ message: 'Server error deactivating station' });
  }
});

module.exports = router;