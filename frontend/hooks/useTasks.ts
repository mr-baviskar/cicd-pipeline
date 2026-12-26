'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from '@/lib/providers/api';
import { extractErrorMessage } from '@/lib/http';
import { buildTaskQuery } from '@/lib/tasks';
import type { Task, TaskListResponse, TaskPayload, TaskQuery, TaskStats, Pagination } from '@/lib/types';

const DEFAULT_QUERY: TaskQuery = {
  page: 1,
  limit: 10,
  search: '',
  status: '',
  priority: '',
  sort: 'created_desc'
};

const FILTER_KEYS = ['search', 'status', 'priority'] as const;

export interface UseTasksResult {
  query: TaskQuery;
  setQuery: (patch: Partial<TaskQuery>) => void;
  resetFilters: () => void;
  items: Task[];
  pagination: Pagination | null;
  stats: TaskStats | null;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  reload: () => void;
  createTask: (payload: TaskPayload) => Promise<boolean>;
  updateTask: (id: string, payload: TaskPayload) => Promise<boolean>;
  updateStatus: (id: string, status: Task['status']) => Promise<void>;
  deleteTask: (id: string) => Promise<boolean>;
}

/**
 * Task list state: server-side filter + paging (query) with client-side sort.
 * Reloads are debounced so typing in the search box does not spam the API.
 */
export function useTasks(enabled: boolean): UseTasksResult {
  const api = useApi();
  const [query, setQueryState] = useState<TaskQuery>(DEFAULT_QUERY);
  const [items, setItems] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiRef = useRef(api);
  apiRef.current = api;
  const queryRef = useRef(query);
  queryRef.current = query;
  const requestId = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const load = useCallback(async (q: TaskQuery) => {
    if (!enabledRef.current) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);

    const [listRes, statsRes] = await Promise.all([
      apiRef.current.request<TaskListResponse>('GET', `/api/tasks?${buildTaskQuery(q)}`, undefined, { silent: true }),
      apiRef.current.request<TaskStats>('GET', '/api/tasks/stats', undefined, { silent: true })
    ]);

    if (id !== requestId.current) return;

    if (listRes.ok && listRes.data) {
      setItems(listRes.data.items ?? []);
      setPagination(listRes.data.pagination ?? null);
    } else if (listRes.status === 401) {
      setError('Sign in to load and manage your tasks.');
      setItems([]);
      setPagination(null);
    } else {
      setError(listRes.networkError || extractErrorMessage(listRes.data) || 'Failed to load tasks.');
    }

    if (statsRes.ok && statsRes.data) setStats(statsRes.data);

    setLoading(false);
  }, []);

  const reload = useCallback(() => {
    window.clearTimeout(timer.current);
    load(queryRef.current);
  }, [load]);

  // Debounced reload whenever the query changes (or auth state becomes ready).
  useEffect(() => {
    if (!enabled) {
      requestId.current += 1;
      setItems([]);
      setPagination(null);
      return;
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => load(queryRef.current), 250);
    return () => window.clearTimeout(timer.current);
  }, [query, enabled, load]);

  const setQuery = useCallback((patch: Partial<TaskQuery>) => {
    setQueryState((prev) => {
      const next = { ...prev, ...patch };
      if (FILTER_KEYS.some((key) => key in patch)) next.page = 1;
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setQueryState((prev) => ({ ...DEFAULT_QUERY, limit: prev.limit, sort: prev.sort }));
  }, []);

  const createTask = useCallback(
    async (payload: TaskPayload) => {
      setMutating(true);
      const res = await apiRef.current.request<{ task: Task }>('POST', '/api/tasks', payload, { silent: true });
      setMutating(false);
      if (res.ok) {
        await load({ ...queryRef.current, page: 1 });
        setQueryState((prev) => ({ ...prev, page: 1 }));
        return true;
      }
      setError(res.networkError || extractErrorMessage(res.data) || 'Could not create the task.');
      return false;
    },
    [load]
  );

  const updateTask = useCallback(
    async (id: string, payload: TaskPayload) => {
      setMutating(true);
      const res = await apiRef.current.request<{ task: Task }>('PATCH', `/api/tasks/${id}`, payload, { silent: true });
      setMutating(false);
      if (res.ok) {
        await load(queryRef.current);
        return true;
      }
      setError(res.networkError || extractErrorMessage(res.data) || 'Could not update the task.');
      return false;
    },
    [load]
  );

  const updateStatus = useCallback(
    async (id: string, status: Task['status']) => {
      await apiRef.current.request<{ task: Task }>('PATCH', `/api/tasks/${id}`, { status }, { silent: true });
      await load(queryRef.current);
    },
    [load]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setMutating(true);
      const res = await apiRef.current.request<null>('DELETE', `/api/tasks/${id}`, undefined, { silent: true });
      setMutating(false);
      if (res.ok) {
        await load(queryRef.current);
        return true;
      }
      setError(res.networkError || extractErrorMessage(res.data) || 'Could not delete the task.');
      return false;
    },
    [load]
  );

  return {
    query,
    setQuery,
    resetFilters,
    items,
    pagination,
    stats,
    loading,
    mutating,
    error,
    reload,
    createTask,
    updateTask,
    updateStatus,
    deleteTask
  };
}
