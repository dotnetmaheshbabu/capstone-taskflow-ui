export interface AuthResponse {
  token: string;
  userId: number;
  fullName: string;
  email: string;
  isAdmin: boolean;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export type ProjectStatus = 'Active' | 'OnHold' | 'Completed' | 'Cancelled';

export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  ownerId: number;
  ownerName: string;
  createdAt: string;
  totalTasks: number;
  completedTasks: number;
}

export interface CreateProjectRequest {
  name: string;
  description: string;
  status: number;
}

export interface UpdateProjectRequest {
  name: string;
  description: string;
  status: number;
}

export type WorkItemStatus = 'ToDo' | 'InProgress' | 'Review' | 'Done';

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  status: WorkItemStatus;
  projectId: number;
  projectName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  projectId: number;
  assigneeId: number | null;
  dueDate: string | null;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  isAdmin: boolean;
  createdAt: string;
}
