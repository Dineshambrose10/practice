import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import OrganizationList from './components/OrganizationList';
import RosterList from './components/RosterList';
import MemberList from './components/MemberList';
import Dashboard from './components/Dashboard';

function App() {
  return (
    <Router>
      <div className="App">
        <header className="App-header">
          <nav className="navbar">
            <div className="nav-brand">
              <Link to="/" className="brand-link">
                <h1>Roster Manager</h1>
              </Link>
            </div>
            <div className="nav-links">
              <Link to="/" className="nav-link">Dashboard</Link>
              <Link to="/organizations" className="nav-link">Organizations</Link>
              <Link to="/rosters" className="nav-link">Rosters</Link>
              <Link to="/members" className="nav-link">Members</Link>
            </div>
          </nav>
        </header>
        
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/organizations" element={<OrganizationList />} />
            <Route path="/rosters" element={<RosterList />} />
            <Route path="/members" element={<MemberList />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
