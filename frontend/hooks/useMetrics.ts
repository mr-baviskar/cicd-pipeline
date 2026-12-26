'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from '@/lib/providers/api';
import { aggregateMetrics, emptySnapshot, parseMetrics, type MetricsSnapshot } from '@/lib/metrics';

const REFRESH_MS = 15_000;

export interface MetricsState {
  snapshot: MetricsSnapshot;
  /** Raw Prometheus payload, kept so the page can offer a "copy raw" action. */
  raw: string;
  /** null while the first scrape is in flight, then true/false. */
  online: boolean | null;
  latency: number | null;
  lastUpdated: number | null;
  loading: boolean;
  refreshing: boolean;
}

const INITIAL: MetricsState = {
  snapshot: emptySnapshot(),
  raw: '',
  online: null,
  latency: null,
  lastUpdated: null,
  loading: true,
  refreshing: false
};

/**
 * Polls `GET /metrics` every 15s while the tab is visible and parses the
 * Prometheus exposition into a dashboard snapshot. Silent so it never hijacks
 * the API console response viewer.
 */
export function useMetrics(): MetricsState & { refresh: () => Promise<void> } {
  const api = useApi();
  const [state, setState] = useState<MetricsState>(INITIAL);
  const apiRef = useRef(api);
  apiRef.current = api;

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, refreshing: true }));
    const res = await apiRef.current.request<string>('GET', '/metrics', undefined, { silent: true, auth: false });
    setState((prev) => {
      const online = res.ok;
      const raw = online && typeof res.data === 'string' ? res.data : '';
      return {
        snapshot: raw ? aggregateMetrics(parseMetrics(raw)) : emptySnapshot(),
        raw,
        online,
        latency: online ? res.ms : null,
        lastUpdated: Date.now(),
        loading: false,
        refreshing: false
      };
    });
  }, []);

  useEffect(() => {
    refresh();
    const id = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refresh, api.baseUrl]);

  return { ...state, refresh };
}
