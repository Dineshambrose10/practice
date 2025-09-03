const express = require('express');
const { body, validationResult } = require('express-validator');
const Application = require('../models/Application');
const Stall = require('../models/Stall');
const Station = require('../models/Station');
const Document = require('../models/Document');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { handleDocumentUpload } = require('../middleware/upload');

const router = express.Router();

// @route   GET /api/applications
// @desc    Get applications (filtered by role)
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    // Filter based on user role
    if (req.user.role === 'licensee') {
      query.licensee = req.user.id;
    } else if (req.user.role === 'ch_os') {
      // Ch.OS can see all applications
    } else if (req.user.role === 'acm') {
      // ACM can see applications that are forwarded by Ch.OS
      query.reviewedBy = { $exists: true };
      query.status = 'In Progress';
    }

    // Add status filter if provided
    if (req.query.status) {
      query.status = req.query.status;
    }

    const applications = await Application.find(query)
      .populate('licensee', 'username email licenseNumber')
      .populate('stall', 'number stallType')
      .populate('stall.station', 'name code')
      .populate('reviewedBy', 'username role')
      .populate('approvedBy', 'username role')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: applications.length,
      data: applications
    });

  } catch (error) {
    console.error('Fetch applications error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
});

// @route   GET /api/applications/:id
// @desc    Get specific application
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('licensee', 'username email licenseNumber contractStatus')
      .populate('stall', 'number stallType platform maxStallVendors maxPlatformVendors')
      .populate('stall.station', 'name code division platforms')
      .populate('reviewedBy', 'username role')
      .populate('approvedBy', 'username role')
      .populate('statusHistory.changedBy', 'username role');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check access permissions
    if (req.user.role === 'licensee' && application.licensee._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      success: true,
      data: application
    });

  } catch (error) {
    console.error('Fetch application error:', error);
    res.status(500).json({ message: 'Server error fetching application' });
  }
});

// @route   POST /api/applications
// @desc    Submit new staff ID application
// @access  Private (Licensee only)
router.post('/', [
  authenticateToken,
  authorizeRole('licensee'),
  handleDocumentUpload,
  body('staffName').trim().notEmpty().withMessage('Staff name is required'),
  body('dateOfBirth').isISO8601().withMessage('Valid date of birth required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
  body('bloodGroup').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('mobileNumber').matches(/^[6-9]\d{9}$/).withMessage('Invalid mobile number'),
  body('aadhaarNumber').matches(/^\d{12}$/).withMessage('Invalid Aadhaar number'),
  body('stationName').trim().notEmpty().withMessage('Station name is required'),
  body('stallNumber').trim().notEmpty().withMessage('Stall number is required'),
  body('platformNumber').trim().notEmpty().withMessage('Platform number is required'),
  body('vendorType').isIn(['Stall Vendor', 'Platform Vendor']).withMessage('Invalid vendor type'),
  body('stall').isMongoId().withMessage('Valid stall ID is required'),
  body('policeValidityDate').isISO8601().withMessage('Police verification validity date required'),
  body('medicalValidityDate').isISO8601().withMessage('Medical certificate validity date required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Validate required documents
    const requiredDocs = ['photograph', 'signature', 'aadhaar', 'policeVerification', 'medicalCertificate'];
    const missingDocs = requiredDocs.filter(doc => !req.files[doc]);
    
    if (missingDocs.length > 0) {
      return res.status(400).json({ 
        message: `Missing required documents: ${missingDocs.join(', ')}` 
      });
    }

    const stall = await Stall.findOne({ 
      _id: req.body.stall,
      licensee: req.user.id,
      isActive: true 
    }).populate('station');

    if (!stall) {
      return res.status(400).json({ message: 'Stall not found or access denied' });
    }

    // Check staff limits
    const vendorType = req.body.vendorType;
    const currentCount = await Application.countDocuments({
      stall: stall._id,
      vendorType,
      status: 'Approved'
    });

    const maxCount = vendorType === 'Stall Vendor' ? stall.maxStallVendors : stall.maxPlatformVendors;
    
    if (currentCount >= maxCount) {
      return res.status(400).json({ 
        message: `Maximum ${vendorType} limit (${maxCount}) reached for this stall` 
      });
    }

    // Check for duplicate Aadhaar
    const existingApplication = await Application.findOne({
      aadhaarNumber: req.body.aadhaarNumber,
      status: { $in: ['In Progress', 'Approved'] }
    });

    if (existingApplication) {
      return res.status(400).json({ 
        message: 'Staff with this Aadhaar number already has an active application' 
      });
    }

    // Create application
    const applicationData = {
      licensee: req.user.id,
      stall: stall._id,
      staffName: req.body.staffName,
      dateOfBirth: new Date(req.body.dateOfBirth),
      gender: req.body.gender,
      bloodGroup: req.body.bloodGroup,
      department: req.body.department,
      mobileNumber: req.body.mobileNumber,
      aadhaarNumber: req.body.aadhaarNumber,
      stationName: req.body.stationName,
      stallNumber: req.body.stallNumber,
      platformNumber: req.body.platformNumber,
      vendorType: req.body.vendorType,
      documents: {}
    };

    // Process uploaded documents
    for (const [fieldName, files] of Object.entries(req.files)) {
      const file = files[0];
      applicationData.documents[fieldName] = {
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        size: file.size,
        uploadedAt: new Date()
      };

      // Add validity dates for certificates
      if (fieldName === 'policeVerification') {
        applicationData.documents[fieldName].validityDate = new Date(req.body.policeValidityDate);
      }
      if (fieldName === 'medicalCertificate') {
        applicationData.documents[fieldName].validityDate = new Date(req.body.medicalValidityDate);
      }
    }

    const application = new Application(applicationData);
    await application.save();

    // Populate for response
    await application.populate([
      { path: 'licensee', select: 'username email' },
      { path: 'stall', select: 'number stallType' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        applicationId: application.applicationId,
        id: application._id,
        status: application.status,
        submittedAt: application.submittedAt
      }
    });

  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({ message: 'Server error submitting application' });
  }
});

// @route   PUT /api/applications/:id/review
// @desc    Review application (Ch.OS forward to ACM or reject)
// @access  Private (Ch.OS only)
router.put('/:id/review', [
  authenticateToken,
  authorizeRole('ch_os'),
  body('action').isIn(['forward', 'reject']).withMessage('Action must be forward or reject'),
  body('remarks').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { action, remarks } = req.body;
    
    const application = await Application.findById(req.params.id)
      .populate('stall');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'In Progress') {
      return res.status(400).json({ message: 'Application is not in progress' });
    }

    if (action === 'reject') {
      application.addStatusChange('Rejected', req.user.id, 'Rejected by Ch.OS', remarks);
    } else {
      // Forward to ACM - keep status as 'In Progress' but mark as reviewed
      application.reviewedBy = req.user.id;
      application.reviewedAt = new Date();
      application.reviewRemarks = remarks || 'Forwarded to ACM for approval';
    }

    await application.save();

    res.json({
      success: true,
      message: action === 'reject' ? 'Application rejected' : 'Application forwarded to ACM',
      data: {
        applicationId: application.applicationId,
        status: application.status,
        reviewedAt: application.reviewedAt
      }
    });

  } catch (error) {
    console.error('Review application error:', error);
    res.status(500).json({ message: 'Server error reviewing application' });
  }
});

// @route   PUT /api/applications/:id/approve
// @desc    Approve or reject application (ACM only)
// @access  Private (ACM only)
router.put('/:id/approve', [
  authenticateToken,
  authorizeRole('acm'),
  body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
  body('remarks').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { action, remarks } = req.body;
    
    const application = await Application.findById(req.params.id)
      .populate('stall')
      .populate('stall.station');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'In Progress' || !application.reviewedBy) {
      return res.status(400).json({ 
        message: 'Application must be reviewed by Ch.OS before ACM action' 
      });
    }

    if (action === 'reject') {
      application.addStatusChange('Rejected', req.user.id, 'Rejected by ACM', remarks);
    } else {
      // Approve - generate ID card number
      const division = application.stall.station.division.toUpperCase().replace(/\s+/g, '');
      const stationCode = application.stall.station.code;
      const idCardNumber = application.generateIdCardNumber(division, stationCode);
      
      application.addStatusChange('Approved', req.user.id, 'Approved by ACM', remarks);
      application.approvedBy = req.user.id;
      application.approvedAt = new Date();
      application.idCardNumber = idCardNumber;
      
      // Set expiry date (1 year from approval)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      application.expiryDate = expiryDate;
    }

    await application.save();

    res.json({
      success: true,
      message: action === 'reject' ? 'Application rejected' : 'Application approved',
      data: {
        applicationId: application.applicationId,
        status: application.status,
        idCardNumber: application.idCardNumber,
        approvedAt: application.approvedAt,
        expiryDate: application.expiryDate
      }
    });

  } catch (error) {
    console.error('Approve application error:', error);
    res.status(500).json({ message: 'Server error processing application' });
  }
});

// @route   PUT /api/applications/:id/status
// @desc    Update application status (Ch.OS only)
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
    
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'Approved') {
      return res.status(400).json({ message: 'Can only change status of approved applications' });
    }

    application.addStatusChange(status, req.user.id, reason, remarks);
    await application.save();

    // Update corresponding ID card status
    const IdCard = require('../models/IdCard');
    const idCard = await IdCard.findOne({ application: application._id });
    if (idCard) {
      idCard.updateStatus(status, req.user.id, reason, remarks);
      await idCard.save();
    }

    res.json({
      success: true,
      message: `Application status updated to ${status}`,
      data: {
        applicationId: application.applicationId,
        status: application.status
      }
    });

  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({ message: 'Server error updating application status' });
  }
});

// @route   GET /api/applications/dashboard
// @desc    Get dashboard statistics
// @access  Private
router.get('/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'licensee') {
      query.licensee = req.user.id;
    }

    const stats = await Application.aggregate([
      { $match: query },
      { $group: { 
        _id: '$status', 
        count: { $sum: 1 } 
      }}
    ]);

    // Convert to object format
    const statusCounts = stats.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    // Add default values for missing statuses
    const allStatuses = ['In Progress', 'Approved', 'Rejected', 'Surrendered', 'Terminated', 'Lost', 'Expired'];
    allStatuses.forEach(status => {
      if (!statusCounts[status]) {
        statusCounts[status] = 0;
      }
    });

    let additionalStats = {};

    if (req.user.role === 'ch_os') {
      // Get pending applications count
      const pendingApplications = await Application.countDocuments({
        status: 'In Progress',
        reviewedBy: { $exists: false }
      });

      additionalStats.pendingReview = pendingApplications;
    }

    if (req.user.role === 'acm') {
      // Get applications forwarded by Ch.OS
      const forwardedApplications = await Application.countDocuments({
        status: 'In Progress',
        reviewedBy: { $exists: true },
        approvedBy: { $exists: false }
      });

      additionalStats.pendingApproval = forwardedApplications;
    }

    res.json({
      success: true,
      data: {
        statusCounts,
        ...additionalStats
      }
    });

  } catch (error) {
    console.error('Fetch dashboard stats error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard statistics' });
  }
});

module.exports = router;