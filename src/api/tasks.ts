import apiClient from './client';
import type { CreateTaskRequest, TaskItem, WorkItemStatus } from '../types';

export interface UpdateTaskRequest {
  title: string;
  description: string;
  assigneeId: number | null;
  dueDate: string | null;
  status: WorkItemStatus;
}

export const getAllTasks = (params?: { status?: string; assigneeId?: number; projectId?: number }) =>
  apiClient.get<TaskItem[]>('/tasks', { params }).then((r) => r.data);

export const createTask = (data: CreateTaskRequest) =>
  apiClient.post<TaskItem>('/tasks', data).then((r) => r.data);

export const getMyTasks = () =>
  apiClient.get<TaskItem[]>('/tasks/mine').then((r) => r.data);

export const getTasksByProject = (projectId: number) =>
  apiClient.get<TaskItem[]>(`/tasks/project/${projectId}`).then((r) => r.data);

export const updateTaskStatus = (id: number, status: WorkItemStatus) =>
  apiClient.put<TaskItem>(`/tasks/${id}/status`, { status }).then((r) => r.data);

export const updateTask = (id: number, data: UpdateTaskRequest) =>
  apiClient.put<TaskItem>(`/tasks/${id}`, data).then((r) => r.data);

export const deleteTask = (id: number) =>
  apiClient.delete(`/tasks/${id}`);
