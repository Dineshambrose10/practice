import React, { useState, useEffect } from 'react';
import { getRosters, createRoster, deleteRoster, getOrganizations } from '../api';
import { Roster, Organization } from '../types';

const RosterList: React.FC = () => {
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    organizationId: '',
    department: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [rostersData, orgsData] = await Promise.all([
        getRosters(),
        getOrganizations()
      ]);
      setRosters(rostersData);
      setOrganizations(orgsData);
    } catch (error) {
      setError('Failed to fetch data');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Roster name is required');
      return;
    }

    if (!formData.organizationId) {
      setError('Organization is required');
      return;
    }

    try {
      await createRoster(formData);
      setSuccess('Roster created successfully!');
      setFormData({ name: '', description: '', organizationId: '', department: '' });
      setShowForm(false);
      fetchData();
    } catch (error) {
      setError('Failed to create roster');
      console.error('Error creating roster:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this roster? This will also delete all associated members.')) {
      try {
        await deleteRoster(id);
        setSuccess('Roster deleted successfully!');
        fetchData();
      } catch (error) {
        setError('Failed to delete roster');
        console.error('Error deleting roster:', error);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const getOrganizationName = (orgId: string) => {
    const org = organizations.find(o => o.id === orgId);
    return org ? org.name : 'Unknown Organization';
  };

  if (loading) {
    return <div className="loading">Loading rosters...</div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Rosters</h1>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="card-header">
        <h2 className="section-title">Manage Rosters</h2>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add Roster'}
        </button>
      </div>

      {showForm && (
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Roster Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="organizationId">Organization *</label>
                <select
                  id="organizationId"
                  name="organizationId"
                  value={formData.organizationId}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select an organization</option>
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input
                  type="text"
                  id="department"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
              />
            </div>
            <div className="form-group">
              <button type="submit" className="btn btn-primary">
                Create Roster
              </button>
            </div>
          </form>
        </div>
      )}

      {organizations.length === 0 ? (
        <div className="empty-state">
          <h3>No Organizations Found</h3>
          <p>You need to create an organization first before creating rosters.</p>
          <a href="/organizations" className="btn btn-primary">
            Create Organization
          </a>
        </div>
      ) : rosters.length === 0 ? (
        <div className="empty-state">
          <h3>No Rosters Found</h3>
          <p>Create your first roster to start managing team members.</p>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowForm(true)}
          >
            Create Roster
          </button>
        </div>
      ) : (
        <div>
          {rosters.map(roster => (
            <div key={roster.id} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{roster.name}</h3>
                  <p className="card-content">{roster.description}</p>
                  <p><strong>Organization:</strong> {getOrganizationName(roster.organizationId)}</p>
                  <p><strong>Department:</strong> {roster.department || 'Not specified'}</p>
                  <small>Created: {new Date(roster.createdAt).toLocaleDateString()}</small>
                </div>
                <div className="card-actions">
                  <button 
                    className="btn btn-danger btn-small"
                    onClick={() => handleDelete(roster.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RosterList;