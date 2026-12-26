import { describe, it, expect } from 'vitest';
import { sortTasks, buildTaskQuery, completionPercent, hasActiveFilters, newId } from '@/lib/tasks';
import type { Task, TaskStats } from '@/lib/types';

function task(over: Partial<Task>): Task {
  return {
    id: over.id ?? 'id',
    title: over.title ?? 'Task',
    description: over.description ?? null,
    status: over.status ?? 'todo',
    priority: over.priority ?? 'medium',
    dueDate: over.dueDate ?? null,
    createdAt: over.createdAt ?? '2024-01-01T00:00:00.000Z',
    updatedAt: over.updatedAt ?? '2024-01-01T00:00:00.000Z'
  };
}

describe('sortTasks', () => {
  const tasks = [
    task({ id: 'a', title: 'Beta', priority: 'low', createdAt: '2024-02-01T00:00:00.000Z', dueDate: '2024-05-01' }),
    task({ id: 'b', title: 'Alpha', priority: 'high', createdAt: '2024-01-01T00:00:00.000Z', dueDate: '2024-03-01' }),
    task({ id: 'c', title: 'Gamma', priority: 'medium', createdAt: '2024-03-01T00:00:00.000Z', dueDate: null })
  ];

  it('sorts newest first by default', () => {
    expect(sortTasks(tasks, 'created_desc').map((t) => t.id)).toEqual(['c', 'a', 'b']);
  });

  it('sorts oldest first', () => {
    expect(sortTasks(tasks, 'created_asc').map((t) => t.id)).toEqual(['b', 'a', 'c']);
  });

  it('sorts by due date, pushing nulls last', () => {
    expect(sortTasks(tasks, 'due_asc').map((t) => t.id)).toEqual(['b', 'a', 'c']);
  });

  it('sorts by priority high to low', () => {
    expect(sortTasks(tasks, 'priority_desc').map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by title A-Z', () => {
    expect(sortTasks(tasks, 'title_asc').map((t) => t.title)).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('does not mutate the input array', () => {
    const copy = tasks.slice();
    sortTasks(tasks, 'title_asc');
    expect(tasks).toEqual(copy);
  });
});

describe('buildTaskQuery', () => {
  it('always includes page and limit', () => {
    expect(buildTaskQuery({ page: 1, limit: 10 })).toBe('page=1&limit=10');
  });

  it('includes only active filters', () => {
    const qs = buildTaskQuery({ page: 2, limit: 20, search: 'api', status: 'todo', priority: 'high' });
    expect(qs).toContain('page=2');
    expect(qs).toContain('limit=20');
    expect(qs).toContain('search=api');
    expect(qs).toContain('status=todo');
    expect(qs).toContain('priority=high');
  });

  it('omits empty filters', () => {
    const qs = buildTaskQuery({ page: 1, limit: 10, search: '', status: '', priority: '' });
    expect(qs).toBe('page=1&limit=10');
  });
});

describe('completionPercent', () => {
  it('returns 0 for null stats or zero total', () => {
    expect(completionPercent(null)).toBe(0);
    expect(completionPercent({ total: 0, byStatus: { todo: 0, in_progress: 0, done: 0 } })).toBe(0);
  });

  it('computes the done percentage', () => {
    const stats: TaskStats = { total: 4, byStatus: { todo: 1, in_progress: 1, done: 2 } };
    expect(completionPercent(stats)).toBe(50);
  });
});

describe('hasActiveFilters', () => {
  it('detects active filters', () => {
    expect(hasActiveFilters({ search: 'x' })).toBe(true);
    expect(hasActiveFilters({ status: 'todo' })).toBe(true);
    expect(hasActiveFilters({ priority: 'high' })).toBe(true);
    expect(hasActiveFilters({ search: '', status: '', priority: '' })).toBe(false);
  });
});

describe('newId', () => {
  it('produces unique ids', () => {
    expect(newId()).not.toBe(newId());
  });
});
