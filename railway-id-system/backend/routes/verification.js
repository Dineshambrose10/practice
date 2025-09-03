const express = require('express');
const path = require('path');
const fs = require('fs');
const Application = require('../models/Application');
const IdCard = require('../models/IdCard');

const router = express.Router();

// @route   GET /verify/:applicationId
// @desc    Public verification page for QR code
// @access  Public
router.get('/:applicationId', async (req, res) => {
  try {
    const application = await Application.findById(req.params.applicationId)
      .populate('stall', 'number stallType platform')
      .populate('stall.station', 'name code division')
      .populate('licensee', 'username licenseNumber');

    if (!application) {
      return res.status(404).json({ 
        success: false,
        message: 'Invalid verification code' 
      });
    }

    if (application.status !== 'Approved') {
      return res.status(200).json({
        success: true,
        isValid: false,
        message: 'This ID card is not valid',
        status: application.status,
        data: {
          applicationId: application.applicationId,
          staffName: application.staffName,
          status: application.status
        }
      });
    }

    // Check if card is expired
    const isExpired = application.expiryDate && new Date() > application.expiryDate;
    
    // Get ID card details
    const idCard = await IdCard.findOne({ application: application._id });
    
    if (isExpired || (idCard && idCard.status !== 'Active')) {
      return res.status(200).json({
        success: true,
        isValid: false,
        message: 'This ID card is no longer valid',
        status: isExpired ? 'Expired' : idCard.status,
        data: {
          applicationId: application.applicationId,
          staffName: application.staffName,
          idCardNumber: application.idCardNumber,
          status: isExpired ? 'Expired' : idCard.status,
          statusChangedAt: idCard ? idCard.statusChangedAt : null,
          statusReason: idCard ? idCard.statusReason : 'Card expired'
        }
      });
    }

    // Return valid card information
    res.json({
      success: true,
      isValid: true,
      message: 'Valid ID card',
      data: {
        applicationId: application.applicationId,
        idCardNumber: application.idCardNumber,
        staffName: application.staffName,
        dateOfBirth: application.dateOfBirth,
        gender: application.gender,
        bloodGroup: application.bloodGroup,
        department: application.department,
        mobileNumber: application.mobileNumber,
        stationName: application.stationName,
        stallNumber: application.stallNumber,
        platformNumber: application.platformNumber,
        vendorType: application.vendorType,
        issuedAt: application.issuedAt,
        expiryDate: application.expiryDate,
        status: 'Active',
        licensee: {
          name: application.licensee.username,
          licenseNumber: application.licensee.licenseNumber
        },
        station: {
          name: application.stall.station.name,
          code: application.stall.station.code,
          division: application.stall.station.division
        }
      }
    });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during verification' 
    });
  }
});

// @route   GET /verify/:applicationId/documents/:documentType
// @desc    Serve document files for verification
// @access  Public (for police and medical certificates only)
router.get('/:applicationId/documents/:documentType', async (req, res) => {
  try {
    const { applicationId, documentType } = req.params;
    
    // Only allow access to police verification and medical certificates
    if (!['policeVerification', 'medicalCertificate'].includes(documentType)) {
      return res.status(403).json({ message: 'Document not accessible' });
    }

    const application = await Application.findById(applicationId);

    if (!application || application.status !== 'Approved') {
      return res.status(404).json({ message: 'Application not found or not approved' });
    }

    const document = application.documents[documentType];
    
    if (!document || !document.path) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const filePath = document.path;
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Document file not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${document.originalName}"`);
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Document serve error:', error);
    res.status(500).json({ message: 'Server error serving document' });
  }
});

// @route   GET /verify/:applicationId/photo
// @desc    Serve staff photograph for verification
// @access  Public
router.get('/:applicationId/photo', async (req, res) => {
  try {
    const application = await Application.findById(req.params.applicationId);

    if (!application || application.status !== 'Approved') {
      return res.status(404).json({ message: 'Application not found or not approved' });
    }

    const photograph = application.documents.photograph;
    
    if (!photograph || !photograph.path) {
      return res.status(404).json({ message: 'Photograph not found' });
    }

    const filePath = photograph.path;
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Photograph file not found' });
    }

    // Determine content type
    const ext = path.extname(filePath).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="staff-photo${ext}"`);
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Photo serve error:', error);
    res.status(500).json({ message: 'Server error serving photograph' });
  }
});

module.exports = router;