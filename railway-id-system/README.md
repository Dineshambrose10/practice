# Railway Division ID Card Management System

A comprehensive web application for digitizing the process of issuing, verifying, and managing ID cards for stall vendors and platform vendors in the railway division.

## Features

### User Roles & Capabilities

#### Licensee (Stakeholder)
- Login with credentials (active contract only)
- Apply for staff ID cards (Stall Vendor or Platform Vendor)
- Upload required documents with validation
- Track application status in real-time
- Download approved ID cards
- View dashboard with application statistics

#### Ch.OS (Chief Office Superintendent)
- Manage all licensees and their contracts
- Add new stalls and assign to licensees
- Review and forward applications to ACM
- Block/unblock licensee accounts
- Manage ID card status (Surrendered, Terminated, Lost)
- View comprehensive dashboards

#### ACM (Assistant Commercial Manager)
- Review applications forwarded by Ch.OS
- Approve or reject applications
- Generate unique ID numbers and QR codes
- Issue official ID cards with embedded security features

### Key Features
- **QR Code Verification**: Each ID card contains a QR code linking to a public verification page
- **Document Management**: Secure upload and storage of photographs, signatures, and certificates
- **Staff Limits**: Enforced limits per stall (max 4 Stall Vendors, max 4 Platform Vendors)
- **Contract Management**: Automatic termination of ID cards when contracts expire
- **Real-time Status**: Live tracking of application and ID card status
- **Security**: JWT authentication, bcrypt password hashing, role-based access control

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript, Bootstrap 5
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer with validation
- **PDF Generation**: PDFKit for ID cards
- **QR Codes**: qrcode library
- **Security**: Helmet, CORS, bcrypt, express-rate-limit

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager

### Installation Steps

1. **Clone and navigate to project**
   ```bash
   cd railway-id-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/railway-id-system
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRE=7d
   ```

4. **Start MongoDB**
   ```bash
   # On Ubuntu/Debian
   sudo systemctl start mongod
   
   # On macOS with Homebrew
   brew services start mongodb-community
   
   # Or run directly
   mongod --dbpath /path/to/your/db
   ```

5. **Seed the database with sample data**
   ```bash
   npm run seed
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Access the application**
   - Open your browser and navigate to `http://localhost:5000`

### Test Credentials

After running the seed script, you can login with these credentials:

- **Ch.OS**: username=`chos_admin`, password=`password123`
- **ACM**: username=`acm_admin`, password=`password123`
- **Licensee 1**: username=`licensee001`, password=`password123`
- **Licensee 2**: username=`licensee002`, password=`password123`

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration (Admin only)
- `GET /api/auth/me` - Get current user profile

### Users Management
- `GET /api/users/licensees` - Get all licensees (Ch.OS)
- `PUT /api/users/licensee/:id/block` - Block/unblock licensee (Ch.OS)
- `PUT /api/users/licensee/:id/contract` - Update contract (Ch.OS)

### Stations & Stalls
- `GET /api/stations` - Get all stations
- `POST /api/stations` - Create station (Ch.OS)
- `GET /api/stalls` - Get stalls (filtered by role)
- `POST /api/stalls` - Create stall (Ch.OS)

### Applications
- `GET /api/applications` - Get applications (filtered by role)
- `POST /api/applications` - Submit new application (Licensee)
- `PUT /api/applications/:id/review` - Review application (Ch.OS)
- `PUT /api/applications/:id/approve` - Approve/reject application (ACM)

### ID Cards
- `POST /api/id-cards/generate/:applicationId` - Generate ID card (ACM)
- `GET /api/id-cards/download/:applicationId` - Download ID card
- `PUT /api/id-cards/:id/status` - Update card status (Ch.OS)

### Public Verification
- `GET /verify/:applicationId` - Public verification page
- `GET /verify/:applicationId/documents/:type` - Serve certificates
- `GET /verify/:applicationId/photo` - Serve staff photograph

## File Structure

```
railway-id-system/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── upload.js
│   ├── models/
│   │   ├── Application.js
│   │   ├── Document.js
│   │   ├── IdCard.js
│   │   ├── Stall.js
│   │   ├── Station.js
│   │   └── User.js
│   ├── routes/
│   │   ├── applications.js
│   │   ├── auth.js
│   │   ├── idCards.js
│   │   ├── stalls.js
│   │   ├── stations.js
│   │   ├── users.js
│   │   └── verification.js
│   ├── seeds/
│   │   └── seedData.js
│   ├── uploads/
│   │   ├── id-cards/
│   │   └── qr-codes/
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── pdfGenerator.js
│   │   └── qrCode.js
│   └── server.js
├── frontend/
│   └── public/
│       ├── css/
│       │   └── styles.css
│       ├── js/
│       │   └── app.js
│       └── index.html
├── .env
├── package.json
└── README.md
```

## Security Features

- **Authentication**: JWT-based authentication with secure token management
- **Authorization**: Role-based access control for all endpoints
- **Password Security**: bcrypt hashing with configurable rounds
- **File Upload Security**: File type validation, size limits, secure storage
- **Rate Limiting**: Protection against brute force attacks
- **CORS**: Configured for specific origins
- **Helmet**: Security headers for protection against common vulnerabilities
- **Input Validation**: Comprehensive validation using express-validator

## Application Workflow

1. **Stall/Licensee Management**: Ch.OS creates and manages stalls, licensees, and contracts
2. **Application Submission**: Licensees submit staff ID applications with required documents
3. **Initial Review**: Ch.OS verifies applications and forwards to ACM or rejects
4. **Final Approval**: ACM approves/rejects and generates ID cards with QR codes
5. **Card Issuance**: Approved cards are available for download
6. **Public Verification**: QR codes link to public verification pages

## Document Requirements

- **Photograph**: JPG/PNG, ≤500KB
- **Signature**: JPG/PNG, ≤200KB
- **Aadhaar Card**: PDF, ≤1MB
- **Police Verification**: PDF, ≤1MB (with validity date)
- **Medical Certificate**: PDF, ≤1MB (with validity date)

## Staff Limits

- Each stall can have maximum 4 Stall Vendors and 4 Platform Vendors
- Staff cannot apply for both categories
- Limits are enforced at application submission

## QR Code Verification

Each approved ID card contains a QR code that:
- Links to a public verification page
- Shows card details in official format
- Displays current status (Active/Expired/Terminated/etc.)
- Provides access to police verification and medical certificates
- Works without authentication for public verification

## Development

### Running in Development Mode
```bash
npm run dev
```

### Database Seeding
```bash
npm run seed
```

### Environment Variables
Copy `.env` and configure:
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `PORT`: Server port (default: 5000)

## Production Deployment

1. Set `NODE_ENV=production` in environment variables
2. Configure production MongoDB URI
3. Set strong JWT_SECRET
4. Configure SMTP settings for email notifications
5. Set up SSL/TLS certificates
6. Configure file storage (AWS S3 or equivalent)
7. Set up automated backups

## Support

For technical support or questions about the system, please contact the development team.

## License

This project is licensed under the ISC License.