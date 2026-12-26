'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from '@/lib/providers/api';
import type { HealthResponse, ReadyResponse } from '@/lib/types';

const MAX_LATENCY_POINTS = 30;
const REFRESH_MS = 15_000;

/** Parse `http_requests_total` out of the Prometheus text exposition. */
export function parseRequestsTotal(text: string): number | null {
  const match = text.match(/^http_requests_total(?:\{[^}]*\})?\s+([\d.]+)/m);
  return match ? Math.round(parseFloat(match[1])) : null;
}

export interface HealthState {
  health: HealthResponse | null;
  /** null while the first check is in flight, then true/false. */
  online: boolean | null;
  /** Raw `/health/ready` payload (present for both ready and not-ready). */
  ready: ReadyResponse | null;
  /** null while the first check is in flight, then true/false. */
  readyOnline: boolean | null;
  latency: number | null;
  latencyHistory: number[];
  requestsServed: number | null;
  lastUpdated: number | null;
  loading: boolean;
  refreshing: boolean;
}

const INITIAL: HealthState = {
  health: null,
  online: null,
  ready: null,
  readyOnline: null,
  latency: null,
  latencyHistory: [],
  requestsServed: null,
  lastUpdated: null,
  loading: true,
  refreshing: false
};

/**
 * Polls `GET /health` (for reachability, version, latency + uptime),
 * `GET /health/ready` (for the database readiness probe) and `GET /metrics`
 * (for the request counter) every 15s while the tab is visible.
 * All calls are silent so they never hijack the API console response viewer.
 */
export function useHealth(): HealthState & { refresh: () => Promise<void> } {
  const api = useApi();
  const [state, setState] = useState<HealthState>(INITIAL);
  const apiRef = useRef(api);
  apiRef.current = api;

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, refreshing: true }));
    const [healthRes, readyRes, metricsRes] = await Promise.all([
      apiRef.current.request<HealthResponse>('GET', '/health', undefined, { silent: true, auth: false }),
      apiRef.current.request<ReadyResponse>('GET', '/health/ready', undefined, { silent: true, auth: false }),
      apiRef.current.request<string>('GET', '/metrics', undefined, { silent: true, auth: false })
    ]);

    setState((prev) => {
      const online = healthRes.ok;
      const latency = online ? healthRes.ms : null;
      const served =
        metricsRes.ok && typeof metricsRes.data === 'string' ? parseRequestsTotal(metricsRes.data) : null;
      const history = latency != null ? [...prev.latencyHistory, latency].slice(-MAX_LATENCY_POINTS) : prev.latencyHistory;
      // A 503 "not-ready" still carries a JSON body, so we keep the payload
      // whenever we got one and only treat a network error as unknown.
      const readyReachable = !readyRes.networkError;
      return {
        health: online ? healthRes.data : null,
        online,
        ready: readyReachable ? readyRes.data : null,
        readyOnline: readyReachable ? readyRes.ok : null,
        latency,
        latencyHistory: history,
        requestsServed: served ?? prev.requestsServed,
        lastUpdated: Date.now(),
        loading: false,
        refreshing: false
      };
    });
  }, []);

  // Re-run immediately whenever the backend target changes (a DevOps override
  // from the Endpoint page) so the dashboard reflects the new endpoint without
  // waiting for the next interval tick.
  useEffect(() => {
    refresh();
    const id = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refresh, api.baseUrl]);

  return { ...state, refresh };
}
