import type { Task, TaskQuery, TaskStats, SortKey } from './types';

const PRIORITY_ORDER: Record<Task['priority'], number> = { high: 3, medium: 2, low: 1 };

/** Client-side sort for the task list (server handles filter + paging). */
export function sortTasks(items: Task[], sort: SortKey): Task[] {
  const arr = items.slice();
  arr.sort((a, b) => {
    switch (sort) {
      case 'created_asc':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'due_asc': {
        const da = a.dueDate ? new Date(a.dueDate).getTime() : Number.POSITIVE_INFINITY;
        const db = b.dueDate ? new Date(b.dueDate).getTime() : Number.POSITIVE_INFINITY;
        return da - db;
      }
      case 'priority_desc':
        return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
      case 'title_asc':
        return a.title.localeCompare(b.title);
      case 'created_desc':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });
  return arr;
}

/** Build the query string for `GET /api/tasks` from the current filters. */
export function buildTaskQuery(query: Partial<TaskQuery>): string {
  const params = new URLSearchParams();
  params.set('page', String(query.page ?? 1));
  params.set('limit', String(query.limit ?? 10));
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  if (query.priority) params.set('priority', query.priority);
  return params.toString();
}

export function completionPercent(stats: TaskStats | null): number {
  if (!stats || !stats.total) return 0;
  return Math.round(((stats.byStatus.done || 0) / stats.total) * 100);
}

/** True when any filter/search is active (drives the "no results" copy). */
export function hasActiveFilters(query: Partial<TaskQuery>): boolean {
  return Boolean(query.search || query.status || query.priority);
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
