import axios from 'axios';
import { Organization, Roster, Member } from './types';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Organizations
export const getOrganizations = async (): Promise<Organization[]> => {
  const response = await api.get('/organizations');
  return response.data;
};

export const createOrganization = async (organization: Omit<Organization, 'id' | 'createdAt'>): Promise<Organization> => {
  const response = await api.post('/organizations', organization);
  return response.data;
};

export const deleteOrganization = async (id: string): Promise<void> => {
  await api.delete(`/organizations/${id}`);
};

// Rosters
export const getRosters = async (organizationId?: string): Promise<Roster[]> => {
  const params = organizationId ? { organizationId } : {};
  const response = await api.get('/rosters', { params });
  return response.data;
};

export const createRoster = async (roster: Omit<Roster, 'id' | 'createdAt'>): Promise<Roster> => {
  const response = await api.post('/rosters', roster);
  return response.data;
};

export const deleteRoster = async (id: string): Promise<void> => {
  await api.delete(`/rosters/${id}`);
};

// Members
export const getMembers = async (rosterId?: string, organizationId?: string): Promise<Member[]> => {
  const params: any = {};
  if (rosterId) params.rosterId = rosterId;
  if (organizationId) params.organizationId = organizationId;
  const response = await api.get('/members', { params });
  return response.data;
};

export const createMember = async (member: Omit<Member, 'id' | 'createdAt' | 'updatedAt'>): Promise<Member> => {
  const response = await api.post('/members', member);
  return response.data;
};

export const updateMember = async (id: string, member: Partial<Member>): Promise<Member> => {
  const response = await api.put(`/members/${id}`, member);
  return response.data;
};

export const deleteMember = async (id: string): Promise<void> => {
  await api.delete(`/members/${id}`);
};