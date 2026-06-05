import apiClient from './client';
import type { User } from '../types';

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  isAdmin: boolean;
}

export const getUsers = () =>
  apiClient.get<User[]>('/users').then((r) => r.data);

export const getUserById = (id: number) =>
  apiClient.get<User>(`/users/${id}`).then((r) => r.data);

export const createUser = (data: CreateUserRequest) =>
  apiClient.post<User>('/users', data).then((r) => r.data);

export const toggleAdmin = (id: number) =>
  apiClient.put<User>(`/users/${id}/toggle-admin`).then((r) => r.data);

export const deleteUser = (id: number) =>
  apiClient.delete(`/users/${id}`);
