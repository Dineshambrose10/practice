const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateIdCard = async (application, qrCodePath) => {
  try {
    const doc = new PDFDocument({
      size: [400, 250], // Credit card size (3.375" x 2.125" at 72 DPI)
      margin: 10
    });

    const fileName = `id-card-${application.applicationId}.pdf`;
    const outputPath = path.join(__dirname, '../uploads/id-cards');
    
    // Ensure directory exists
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }

    const filePath = path.join(outputPath, fileName);
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Card background and border
    doc.rect(0, 0, 400, 250).fillAndStroke('#f8f9fa', '#dee2e6');
    doc.rect(5, 5, 390, 240).stroke('#007bff');

    // Header
    doc.fillColor('#007bff')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text('RAILWAY DIVISION', 15, 15, { align: 'center', width: 370 })
       .fontSize(12)
       .text('STAFF IDENTIFICATION CARD', 15, 32, { align: 'center', width: 370 });

    // Staff photo placeholder (if available)
    if (application.documents.photograph && fs.existsSync(application.documents.photograph.path)) {
      try {
        doc.image(application.documents.photograph.path, 15, 55, { width: 60, height: 75 });
      } catch (imageError) {
        // If image fails, show placeholder
        doc.rect(15, 55, 60, 75).stroke();
        doc.fillColor('#666')
           .fontSize(8)
           .text('PHOTO', 25, 85);
      }
    } else {
      doc.rect(15, 55, 60, 75).stroke();
      doc.fillColor('#666')
         .fontSize(8)
         .text('PHOTO', 25, 85);
    }

    // Staff details
    doc.fillColor('#000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('Name:', 85, 55)
       .font('Helvetica')
       .text(application.staffName, 115, 55)
       
       .font('Helvetica-Bold')
       .text('ID No:', 85, 70)
       .font('Helvetica')
       .text(application.idCardNumber, 115, 70)
       
       .font('Helvetica-Bold')
       .text('DOB:', 85, 85)
       .font('Helvetica')
       .text(application.dateOfBirth.toLocaleDateString('en-GB'), 115, 85)
       
       .font('Helvetica-Bold')
       .text('Blood Group:', 85, 100)
       .font('Helvetica')
       .text(application.bloodGroup, 145, 100)
       
       .font('Helvetica-Bold')
       .text('Mobile:', 85, 115)
       .font('Helvetica')
       .text(application.mobileNumber, 115, 115)
       
       .font('Helvetica-Bold')
       .text('Department:', 85, 130)
       .font('Helvetica')
       .text(application.department, 130, 130);

    // Location details
    doc.font('Helvetica-Bold')
       .text('Station:', 15, 145)
       .font('Helvetica')
       .text(application.stationName, 50, 145)
       
       .font('Helvetica-Bold')
       .text('Stall:', 15, 160)
       .font('Helvetica')
       .text(application.stallNumber, 40, 160)
       
       .font('Helvetica-Bold')
       .text('Platform:', 85, 160)
       .font('Helvetica')
       .text(application.platformNumber, 125, 160)
       
       .font('Helvetica-Bold')
       .text('Type:', 165, 160)
       .font('Helvetica')
       .text(application.vendorType, 190, 160);

    // QR Code
    if (qrCodePath && fs.existsSync(qrCodePath)) {
      doc.image(qrCodePath, 320, 55, { width: 60, height: 60 });
    }

    // Footer
    doc.fillColor('#666')
       .fontSize(8)
       .text(`Issued: ${application.approvedAt.toLocaleDateString('en-GB')}`, 15, 190)
       .text(`Expires: ${application.expiryDate.toLocaleDateString('en-GB')}`, 15, 202)
       .text('Authorized Signature', 250, 190)
       
       // Signature line
       .moveTo(250, 210)
       .lineTo(380, 210)
       .stroke();

    // Valid until notice
    doc.fillColor('#dc3545')
       .fontSize(8)
       .font('Helvetica-Bold')
       .text(`Valid until: ${application.expiryDate.toLocaleDateString('en-GB')}`, 15, 225, { 
         align: 'center', 
         width: 370 
       });

    doc.end();

    return new Promise((resolve, reject) => {
      stream.on('finish', () => {
        resolve({
          path: filePath,
          relativePath: `uploads/id-cards/${fileName}`,
          fileName: fileName
        });
      });

      stream.on('error', (error) => {
        reject(error);
      });
    });

  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate ID card PDF');
  }
};

module.exports = {
  generateIdCard
};