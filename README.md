# Roster Creation Web App

A modern, full-stack web application for managing organizational rosters. Built with React (TypeScript) frontend and Node.js/Express backend.

## Features

- **Organization Management**: Create and manage multiple organizations
- **Roster Creation**: Create rosters for different departments within organizations
- **Member Management**: Add, edit, and delete team members with detailed information
- **Dashboard**: Overview of all organizations, rosters, and members
- **Responsive Design**: Modern UI that works on desktop and mobile devices
- **Real-time Updates**: Instant updates when data changes

## Tech Stack

### Frontend
- React 18 with TypeScript
- React Router for navigation
- Axios for API calls
- Modern CSS with responsive design

### Backend
- Node.js with Express
- RESTful API architecture
- In-memory storage (easily extensible to database)
- CORS enabled for cross-origin requests

## Project Structure

```
roster-creation-app/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── types.ts       # TypeScript interfaces
│   │   ├── api.ts         # API service functions
│   │   └── App.tsx        # Main app component
│   └── package.json
├── server.js              # Express backend
├── package.json           # Backend dependencies
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### 1. Clone the repository
```bash
git clone <repository-url>
cd roster-creation-app
```

### 2. Install backend dependencies
```bash
npm install
```

### 3. Install frontend dependencies
```bash
cd client
npm install
cd ..
```

### 4. Start the application

#### Development Mode (both frontend and backend)
```bash
npm run dev
```

#### Production Mode
```bash
# Build the frontend
npm run build

# Start the server
npm start
```

## API Endpoints

### Organizations
- `GET /api/organizations` - Get all organizations
- `POST /api/organizations` - Create new organization
- `DELETE /api/organizations/:id` - Delete organization

### Rosters
- `GET /api/rosters` - Get all rosters (optional: ?organizationId=id)
- `POST /api/rosters` - Create new roster
- `DELETE /api/rosters/:id` - Delete roster

### Members
- `GET /api/members` - Get all members (optional: ?rosterId=id or ?organizationId=id)
- `POST /api/members` - Create new member
- `PUT /api/members/:id` - Update member
- `DELETE /api/members/:id` - Delete member

## Usage

1. **Create Organizations**: Start by creating one or more organizations
2. **Create Rosters**: Add rosters to organizations, specifying departments
3. **Add Members**: Add team members to rosters with their contact information and positions
4. **Manage Data**: Edit member information, delete entries, or reorganize as needed

## Data Models

### Organization
- `id`: Unique identifier
- `name`: Organization name
- `description`: Organization description
- `createdAt`: Creation timestamp

### Roster
- `id`: Unique identifier
- `name`: Roster name
- `description`: Roster description
- `organizationId`: Reference to organization
- `department`: Department name
- `createdAt`: Creation timestamp

### Member
- `id`: Unique identifier
- `firstName`: Member's first name
- `lastName`: Member's last name
- `email`: Email address
- `phone`: Phone number (optional)
- `position`: Job position (optional)
- `rosterId`: Reference to roster
- `organizationId`: Reference to organization
- `createdAt`: Creation timestamp
- `updatedAt`: Last update timestamp

## Development

### Available Scripts

#### Backend
- `npm start` - Start production server
- `npm run server` - Start development server with nodemon
- `npm run dev` - Start both frontend and backend in development mode

#### Frontend
- `npm run client` - Start React development server
- `npm run build` - Build for production
- `npm test` - Run tests

## Deployment

### Environment Variables
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `REACT_APP_API_URL` - API base URL for frontend

### Production Deployment
1. Build the React app: `npm run build`
2. Set `NODE_ENV=production`
3. Start the server: `npm start`

The Express server will serve the built React app in production mode.

## Future Enhancements

- **Database Integration**: Replace in-memory storage with MongoDB/PostgreSQL
- **Authentication**: Add user authentication and authorization
- **File Upload**: Support for member photos and documents
- **Export Features**: Export rosters to CSV/PDF
- **Search & Filter**: Advanced search and filtering capabilities
- **Notifications**: Email notifications for roster changes
- **Audit Trail**: Track changes and maintain history
- **Bulk Operations**: Import/export members in bulk

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please create an issue in the repository.