const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const ensureUploadDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads');
    ensureUploadDir(uploadPath);
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// File filter function
const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    'photograph': ['image/jpeg', 'image/png'],
    'signature': ['image/jpeg', 'image/png'],
    'aadhaar': ['application/pdf'],
    'policeVerification': ['application/pdf'],
    'medicalCertificate': ['application/pdf']
  };

  const allowedMimes = allowedTypes[file.fieldname] || [];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type for ${file.fieldname}. Allowed: ${allowedMimes.join(', ')}`), false);
  }
};

// File size limits
const limits = {
  fileSize: 1048576, // 1MB default
  files: 5 // Maximum 5 files per request
};

// Create multer instance
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: limits
});

// Custom middleware to handle specific file size limits
const handleDocumentUpload = (req, res, next) => {
  const dynamicLimits = {
    'photograph': 500 * 1024, // 500 KB
    'signature': 200 * 1024,  // 200 KB
    'aadhaar': 1024 * 1024,   // 1 MB
    'policeVerification': 1024 * 1024, // 1 MB
    'medicalCertificate': 1024 * 1024  // 1 MB
  };

  const uploadMiddleware = upload.fields([
    { name: 'photograph', maxCount: 1 },
    { name: 'signature', maxCount: 1 },
    { name: 'aadhaar', maxCount: 1 },
    { name: 'policeVerification', maxCount: 1 },
    { name: 'medicalCertificate', maxCount: 1 }
  ]);

  uploadMiddleware(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File size too large' });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ message: 'Unexpected file field' });
        }
      }
      return res.status(400).json({ message: err.message });
    }

    // Check individual file size limits
    if (req.files) {
      for (const [fieldName, files] of Object.entries(req.files)) {
        const file = files[0];
        const maxSize = dynamicLimits[fieldName];
        
        if (file && file.size > maxSize) {
          // Delete the uploaded file
          fs.unlink(file.path, () => {});
          return res.status(400).json({ 
            message: `${fieldName} file size exceeds limit of ${maxSize / 1024} KB` 
          });
        }
      }
    }

    next();
  });
};

module.exports = {
  upload,
  handleDocumentUpload
};