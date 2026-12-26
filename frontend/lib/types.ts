// Shared domain + transport types. Mirrors the backend API contracts exactly.

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}

export interface TaskStats {
  total: number;
  byStatus: Record<TaskStatus, number>;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  service: string;
  version: string;
  uptime: number;
  environment: string;
}

export interface ReadyResponse {
  status: string;
  checks: { database: string };
  timestamp: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user: User;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface TaskPayload {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type SortKey =
  | 'created_desc'
  | 'created_asc'
  | 'due_asc'
  | 'priority_desc'
  | 'title_asc';

export interface TaskQuery {
  page: number;
  limit: number;
  search: string;
  status: '' | TaskStatus;
  priority: '' | TaskPriority;
  sort: SortKey;
}

export interface HistoryEntry {
  id: string;
  time: number;
  method: HttpMethod;
  endpoint: string;
  status: number | 'ERR';
  ms: number;
  ok: boolean;
}

export interface ResponseRecord {
  label: string;
  statusText: string;
  status: number;
  ok: boolean;
  ms: number;
  data: unknown;
  raw: string;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  statusText: string;
  ms: number;
  data: T | null;
  raw: string;
  /** Set only when the request never reached the server (DNS/CORS/offline). */
  networkError?: string;
}

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
