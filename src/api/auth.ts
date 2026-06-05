import apiClient from './client';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types';

export const register = (data: RegisterRequest) =>
  apiClient.post<AuthResponse>('/auth/register', data).then((r) => r.data);

export const login = (data: LoginRequest) =>
  apiClient.post<AuthResponse>('/auth/login', data).then((r) => r.data);

export const logout = () =>
  apiClient.post('/auth/logout');
