const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const generateQRCode = async (data, filename) => {
  try {
    const qrCodePath = path.join(__dirname, '../uploads/qr-codes');
    
    // Ensure QR codes directory exists
    if (!fs.existsSync(qrCodePath)) {
      fs.mkdirSync(qrCodePath, { recursive: true });
    }

    const filePath = path.join(qrCodePath, `${filename}.png`);
    
    // Generate QR code with options
    const options = {
      errorCorrectionLevel: 'M',
      type: 'png',
      quality: 0.92,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      width: 200
    };

    await QRCode.toFile(filePath, data, options);
    
    return {
      path: filePath,
      relativePath: `uploads/qr-codes/${filename}.png`,
      data: data
    };

  } catch (error) {
    console.error('QR Code generation error:', error);
    throw new Error('Failed to generate QR code');
  }
};

const generateVerificationURL = (applicationId) => {
  const baseURL = process.env.QR_BASE_URL || 'http://localhost:5000/verify';
  return `${baseURL}/${applicationId}`;
};

module.exports = {
  generateQRCode,
  generateVerificationURL
};