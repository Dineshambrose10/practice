export interface Organization {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Roster {
  id: string;
  name: string;
  description: string;
  organizationId: string;
  department: string;
  createdAt: string;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  rosterId: string;
  organizationId: string;
  createdAt: string;
  updatedAt?: string;
}