import React, { useState, useEffect } from 'react';
import { getOrganizations, createOrganization, deleteOrganization } from '../api';
import { Organization } from '../types';

const OrganizationList: React.FC = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const fetchOrganizations = async () => {
    try {
      const data = await getOrganizations();
      setOrganizations(data);
    } catch (error) {
      setError('Failed to fetch organizations');
      console.error('Error fetching organizations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Organization name is required');
      return;
    }

    try {
      await createOrganization(formData);
      setSuccess('Organization created successfully!');
      setFormData({ name: '', description: '' });
      setShowForm(false);
      fetchOrganizations();
    } catch (error) {
      setError('Failed to create organization');
      console.error('Error creating organization:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this organization? This will also delete all associated rosters and members.')) {
      try {
        await deleteOrganization(id);
        setSuccess('Organization deleted successfully!');
        fetchOrganizations();
      } catch (error) {
        setError('Failed to delete organization');
        console.error('Error deleting organization:', error);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (loading) {
    return <div className="loading">Loading organizations...</div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Organizations</h1>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="card-header">
        <h2 className="section-title">Manage Organizations</h2>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add Organization'}
        </button>
      </div>

      {showForm && (
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Organization Name *</label>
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
                Create Organization
              </button>
            </div>
          </form>
        </div>
      )}

      {organizations.length === 0 ? (
        <div className="empty-state">
          <h3>No Organizations Found</h3>
          <p>Create your first organization to get started with roster management.</p>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowForm(true)}
          >
            Create Organization
          </button>
        </div>
      ) : (
        <div>
          {organizations.map(org => (
            <div key={org.id} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{org.name}</h3>
                  <p className="card-content">{org.description}</p>
                  <small>Created: {new Date(org.createdAt).toLocaleDateString()}</small>
                </div>
                <div className="card-actions">
                  <button 
                    className="btn btn-danger btn-small"
                    onClick={() => handleDelete(org.id)}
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

export default OrganizationList;