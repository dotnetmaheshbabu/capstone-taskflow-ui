import apiClient from './client';
import type { CreateProjectRequest, Project, UpdateProjectRequest } from '../types';

export const getProjects = (params?: { name?: string; status?: number; ownerId?: number }) =>
  apiClient.get<Project[]>('/projects', { params }).then((r) => r.data);

export const getProjectById = (id: number) =>
  apiClient.get<Project>(`/projects/${id}`).then((r) => r.data);

export const createProject = (data: CreateProjectRequest) =>
  apiClient.post<Project>('/projects', data).then((r) => r.data);

export const updateProject = (id: number, data: UpdateProjectRequest) =>
  apiClient.put<Project>(`/projects/${id}`, data).then((r) => r.data);

export const deleteProject = (id: number) =>
  apiClient.delete(`/projects/${id}`);
