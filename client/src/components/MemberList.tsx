import React, { useState, useEffect } from 'react';
import { getMembers, createMember, updateMember, deleteMember, getRosters, getOrganizations } from '../api';
import { Member, Roster, Organization } from '../types';

const MemberList: React.FC = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    position: '',
    rosterId: '',
    organizationId: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [membersData, rostersData, orgsData] = await Promise.all([
        getMembers(),
        getRosters(),
        getOrganizations()
      ]);
      setMembers(membersData);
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

    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setError('First name and last name are required');
      return;
    }

    if (!formData.email.trim()) {
      setError('Email is required');
      return;
    }

    if (!formData.rosterId) {
      setError('Roster is required');
      return;
    }

    try {
      if (editingMember) {
        await updateMember(editingMember.id, formData);
        setSuccess('Member updated successfully!');
      } else {
        await createMember(formData);
        setSuccess('Member created successfully!');
      }
      
      resetForm();
      fetchData();
    } catch (error) {
      setError(editingMember ? 'Failed to update member' : 'Failed to create member');
      console.error('Error saving member:', error);
    }
  };

  const handleEdit = (member: Member) => {
    setEditingMember(member);
    setFormData({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      phone: member.phone,
      position: member.position,
      rosterId: member.rosterId,
      organizationId: member.organizationId
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this member?')) {
      try {
        await deleteMember(id);
        setSuccess('Member deleted successfully!');
        fetchData();
      } catch (error) {
        setError('Failed to delete member');
        console.error('Error deleting member:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      position: '',
      rosterId: '',
      organizationId: ''
    });
    setEditingMember(null);
    setShowForm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Auto-populate organization when roster is selected
    if (name === 'rosterId' && value) {
      const selectedRoster = rosters.find(r => r.id === value);
      if (selectedRoster) {
        setFormData(prev => ({
          ...prev,
          organizationId: selectedRoster.organizationId
        }));
      }
    }
  };

  const getRosterName = (rosterId: string) => {
    const roster = rosters.find(r => r.id === rosterId);
    return roster ? roster.name : 'Unknown Roster';
  };

  const getOrganizationName = (orgId: string) => {
    const org = organizations.find(o => o.id === orgId);
    return org ? org.name : 'Unknown Organization';
  };

  if (loading) {
    return <div className="loading">Loading members...</div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Members</h1>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="card-header">
        <h2 className="section-title">Manage Members</h2>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add Member'}
        </button>
      </div>

      {showForm && (
        <div className="form-container">
          <h3>{editingMember ? 'Edit Member' : 'Add New Member'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name *</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="position">Position</label>
                <input
                  type="text"
                  id="position"
                  name="position"
                  value={formData.position}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="rosterId">Roster *</label>
                <select
                  id="rosterId"
                  name="rosterId"
                  value={formData.rosterId}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select a roster</option>
                  {rosters.map(roster => (
                    <option key={roster.id} value={roster.id}>
                      {roster.name} ({getOrganizationName(roster.organizationId)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <button type="submit" className="btn btn-primary">
                {editingMember ? 'Update Member' : 'Create Member'}
              </button>
              {editingMember && (
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={resetForm}
                  style={{ marginLeft: '1rem' }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {rosters.length === 0 ? (
        <div className="empty-state">
          <h3>No Rosters Found</h3>
          <p>You need to create a roster first before adding members.</p>
          <a href="/rosters" className="btn btn-primary">
            Create Roster
          </a>
        </div>
      ) : members.length === 0 ? (
        <div className="empty-state">
          <h3>No Members Found</h3>
          <p>Add your first team member to get started.</p>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowForm(true)}
          >
            Add Member
          </button>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Position</th>
                <th>Roster</th>
                <th>Organization</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map(member => (
                <tr key={member.id}>
                  <td>{member.firstName} {member.lastName}</td>
                  <td>{member.email}</td>
                  <td>{member.phone || 'N/A'}</td>
                  <td>{member.position || 'N/A'}</td>
                  <td>{getRosterName(member.rosterId)}</td>
                  <td>{getOrganizationName(member.organizationId)}</td>
                  <td>
                    <button 
                      className="btn btn-secondary btn-small"
                      onClick={() => handleEdit(member)}
                      style={{ marginRight: '0.5rem' }}
                    >
                      Edit
                    </button>
                    <button 
                      className="btn btn-danger btn-small"
                      onClick={() => handleDelete(member.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MemberList;