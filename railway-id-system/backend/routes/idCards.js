const express = require('express');
const { body, validationResult } = require('express-validator');
const path = require('path');
const fs = require('fs');
const Application = require('../models/Application');
const IdCard = require('../models/IdCard');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { generateQRCode, generateVerificationURL } = require('../utils/qrCode');
const { generateIdCard } = require('../utils/pdfGenerator');

const router = express.Router();

// @route   POST /api/id-cards/generate/:applicationId
// @desc    Generate ID card for approved application
// @access  Private (ACM only)
router.post('/generate/:applicationId', authenticateToken, authorizeRole('acm'), async (req, res) => {
  try {
    const application = await Application.findById(req.params.applicationId)
      .populate('stall')
      .populate('stall.station')
      .populate('licensee', 'username email');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'Approved') {
      return res.status(400).json({ message: 'Application must be approved first' });
    }

    // Check if ID card already exists
    const existingCard = await IdCard.findOne({ application: application._id });
    if (existingCard) {
      return res.status(400).json({ message: 'ID card already generated for this application' });
    }

    // Generate verification URL and QR code
    const verificationURL = generateVerificationURL(application._id);
    const qrCodeResult = await generateQRCode(verificationURL, `qr-${application.applicationId}`);

    // Generate PDF ID card
    const pdfResult = await generateIdCard(application, qrCodeResult.path);

    // Create ID card record
    const idCard = new IdCard({
      application: application._id,
      cardNumber: application.idCardNumber,
      qrCode: qrCodeResult.relativePath,
      qrCodeData: verificationURL,
      cardPdfPath: pdfResult.relativePath,
      issuedBy: req.user.id,
      expiryDate: application.expiryDate
    });

    await idCard.save();

    // Update application with card details
    application.qrCode = qrCodeResult.relativePath;
    application.idCardPath = pdfResult.relativePath;
    application.issuedAt = new Date();
    await application.save();

    res.json({
      success: true,
      message: 'ID card generated successfully',
      data: {
        cardNumber: idCard.cardNumber,
        cardPath: pdfResult.relativePath,
        qrCode: qrCodeResult.relativePath,
        issuedAt: idCard.issuedAt,
        expiryDate: idCard.expiryDate
      }
    });

  } catch (error) {
    console.error('Generate ID card error:', error);
    res.status(500).json({ message: 'Server error generating ID card' });
  }
});

// @route   GET /api/id-cards/download/:applicationId
// @desc    Download ID card PDF
// @access  Private (Licensee for own cards, Ch.OS/ACM for all)
router.get('/download/:applicationId', authenticateToken, async (req, res) => {
  try {
    const application = await Application.findById(req.params.applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check access permissions
    if (req.user.role === 'licensee' && application.licensee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (application.status !== 'Approved' || !application.idCardPath) {
      return res.status(400).json({ message: 'ID card not available for download' });
    }

    const filePath = path.join(__dirname, '../', application.idCardPath);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'ID card file not found' });
    }

    res.download(filePath, `ID-Card-${application.idCardNumber}.pdf`, (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(500).json({ message: 'Error downloading file' });
      }
    });

  } catch (error) {
    console.error('Download ID card error:', error);
    res.status(500).json({ message: 'Server error downloading ID card' });
  }
});

// @route   GET /api/id-cards
// @desc    Get all ID cards (filtered by role)
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'licensee') {
      // Get applications for this licensee
      const applications = await Application.find({ 
        licensee: req.user.id,
        status: 'Approved' 
      }).select('_id');
      
      query.application = { $in: applications.map(app => app._id) };
    }

    const idCards = await IdCard.find(query)
      .populate({
        path: 'application',
        select: 'staffName applicationId vendorType stationName stallNumber',
        populate: {
          path: 'licensee',
          select: 'username email'
        }
      })
      .populate('issuedBy', 'username role')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: idCards.length,
      data: idCards
    });

  } catch (error) {
    console.error('Fetch ID cards error:', error);
    res.status(500).json({ message: 'Server error fetching ID cards' });
  }
});

// @route   PUT /api/id-cards/:id/status
// @desc    Update ID card status
// @access  Private (Ch.OS only)
router.put('/:id/status', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('status').isIn(['Surrendered', 'Terminated', 'Lost']).withMessage('Invalid status'),
  body('reason').trim().notEmpty().withMessage('Reason is required'),
  body('remarks').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, reason, remarks } = req.body;
    
    const idCard = await IdCard.findById(req.params.id);

    if (!idCard) {
      return res.status(404).json({ message: 'ID card not found' });
    }

    if (idCard.status !== 'Active') {
      return res.status(400).json({ message: 'Can only change status of active ID cards' });
    }

    idCard.updateStatus(status, req.user.id, reason, remarks);
    await idCard.save();

    // Update corresponding application status
    const application = await Application.findById(idCard.application);
    if (application) {
      application.addStatusChange(status, req.user.id, reason, remarks);
      await application.save();
    }

    res.json({
      success: true,
      message: `ID card status updated to ${status}`,
      data: {
        cardNumber: idCard.cardNumber,
        status: idCard.status,
        statusChangedAt: idCard.statusChangedAt
      }
    });

  } catch (error) {
    console.error('Update ID card status error:', error);
    res.status(500).json({ message: 'Server error updating ID card status' });
  }
});

module.exports = router;