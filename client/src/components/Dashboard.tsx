import React, { useState, useEffect } from 'react';
import { getOrganizations, getRosters, getMembers } from '../api';
import { Organization, Roster, Member } from '../types';

const Dashboard: React.FC = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [orgsData, rostersData, membersData] = await Promise.all([
          getOrganizations(),
          getRosters(),
          getMembers()
        ]);
        setOrganizations(orgsData);
        setRosters(rostersData);
        setMembers(membersData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Dashboard</h1>
      
      <div className="dashboard-grid">
        <div className="stats-card">
          <div className="stats-number">{organizations.length}</div>
          <div className="stats-label">Organizations</div>
        </div>
        
        <div className="stats-card">
          <div className="stats-number">{rosters.length}</div>
          <div className="stats-label">Rosters</div>
        </div>
        
        <div className="stats-card">
          <div className="stats-number">{members.length}</div>
          <div className="stats-label">Members</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 className="section-title">Recent Organizations</h2>
          {organizations.length > 0 ? (
            <div>
              {organizations.slice(0, 3).map(org => (
                <div key={org.id} className="card-content">
                  <h3>{org.name}</h3>
                  <p>{org.description}</p>
                  <small>Created: {new Date(org.createdAt).toLocaleDateString()}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No organizations yet. Create your first organization to get started!</p>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="section-title">Recent Rosters</h2>
          {rosters.length > 0 ? (
            <div>
              {rosters.slice(0, 3).map(roster => (
                <div key={roster.id} className="card-content">
                  <h3>{roster.name}</h3>
                  <p>{roster.description}</p>
                  <p><strong>Department:</strong> {roster.department}</p>
                  <small>Created: {new Date(roster.createdAt).toLocaleDateString()}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No rosters yet. Create your first roster to get started!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;