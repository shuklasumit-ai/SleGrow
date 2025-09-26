// Types for user management system
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: string;
  status: string;
  departmentId?: number;
  managerId?: number;
  profilePicture?: string;
  username?: string;
  createdAt: string;
  updatedAt: string;
  department?: Department;
  manager?: User;
}

export interface Department {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  departmentId?: number;
  managerId?: number;
  status: string;
  expiresAt: string;
  createdAt: string;
  invitedBy: number;
}

export interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  departmentId?: number;
  managerId?: number;
}