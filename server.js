const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// In-memory storage (in production, use a database)
let organizations = [];
let rosters = [];
let members = [];

// API Routes

// Organizations
app.get('/api/organizations', (req, res) => {
  res.json(organizations);
});

app.post('/api/organizations', (req, res) => {
  const { name, description } = req.body;
  const newOrg = {
    id: uuidv4(),
    name,
    description,
    createdAt: new Date().toISOString()
  };
  organizations.push(newOrg);
  res.status(201).json(newOrg);
});

app.delete('/api/organizations/:id', (req, res) => {
  const { id } = req.params;
  organizations = organizations.filter(org => org.id !== id);
  // Also remove associated rosters and members
  rosters = rosters.filter(roster => roster.organizationId !== id);
  members = members.filter(member => member.organizationId !== id);
  res.status(204).send();
});

// Rosters
app.get('/api/rosters', (req, res) => {
  const { organizationId } = req.query;
  let filteredRosters = rosters;
  if (organizationId) {
    filteredRosters = rosters.filter(roster => roster.organizationId === organizationId);
  }
  res.json(filteredRosters);
});

app.post('/api/rosters', (req, res) => {
  const { name, description, organizationId, department } = req.body;
  const newRoster = {
    id: uuidv4(),
    name,
    description,
    organizationId,
    department,
    createdAt: new Date().toISOString()
  };
  rosters.push(newRoster);
  res.status(201).json(newRoster);
});

app.delete('/api/rosters/:id', (req, res) => {
  const { id } = req.params;
  rosters = rosters.filter(roster => roster.id !== id);
  // Remove associated members
  members = members.filter(member => member.rosterId !== id);
  res.status(204).send();
});

// Members
app.get('/api/members', (req, res) => {
  const { rosterId, organizationId } = req.query;
  let filteredMembers = members;
  if (rosterId) {
    filteredMembers = members.filter(member => member.rosterId === rosterId);
  } else if (organizationId) {
    filteredMembers = members.filter(member => member.organizationId === organizationId);
  }
  res.json(filteredMembers);
});

app.post('/api/members', (req, res) => {
  const { firstName, lastName, email, phone, position, rosterId, organizationId } = req.body;
  const newMember = {
    id: uuidv4(),
    firstName,
    lastName,
    email,
    phone,
    position,
    rosterId,
    organizationId,
    createdAt: new Date().toISOString()
  };
  members.push(newMember);
  res.status(201).json(newMember);
});

app.put('/api/members/:id', (req, res) => {
  const { id } = req.params;
  const { firstName, lastName, email, phone, position } = req.body;
  
  const memberIndex = members.findIndex(member => member.id === id);
  if (memberIndex === -1) {
    return res.status(404).json({ error: 'Member not found' });
  }
  
  members[memberIndex] = {
    ...members[memberIndex],
    firstName,
    lastName,
    email,
    phone,
    position,
    updatedAt: new Date().toISOString()
  };
  
  res.json(members[memberIndex]);
});

app.delete('/api/members/:id', (req, res) => {
  const { id } = req.params;
  members = members.filter(member => member.id !== id);
  res.status(204).send();
});

// Serve static files from React app
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});