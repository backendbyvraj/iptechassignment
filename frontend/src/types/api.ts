export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RefreshResponse {
  accessToken: string;
}

export type ProjectMemberRole = "owner" | "member";
export type TaskStatus = "todo" | "in_progress" | "done";
export type Priority = "low" | "medium" | "high";
export type ExportStatus = "pending" | "processing" | "completed" | "failed";

export interface Project {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  createdAt: string;
  memberCount: number;
  taskCount: number;
  role: ProjectMemberRole;
}

export interface ProjectDetail extends Project {
  members: Array<{ userId: string; role: ProjectMemberRole; user: User }>;
  tasks: Task[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  assignedTo?: string | null;
  dueDate?: string | null;
  createdAt: string;
  assignee?: User;
}

export interface ExportRecord {
  id: string;
  projectId: string;
  status: ExportStatus;
  filePath?: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
