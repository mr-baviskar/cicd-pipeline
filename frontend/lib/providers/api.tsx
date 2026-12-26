'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { defaultBaseUrl, normalizeBaseUrl } from '../config';
import { request as httpRequest } from '../http';
import {
  readToken,
  writeToken,
  readRefreshToken,
  writeRefreshToken,
  clearAuthStorage,
  readApiUrl,
  writeApiUrl,
  clearApiUrl
} from '../storage';
import { newId } from '../tasks';
import type { ApiResult, AuthResponse, HistoryEntry, HttpMethod, ResponseRecord } from '../types';

interface RequestOpts {
  /** Do not surface the result in the API Console response viewer. */
  silent?: boolean;
  /** Attach the bearer token (default true). */
  auth?: boolean;
}

interface ApiContextValue {
  baseUrl: string;
  /** Override the backend target; trimmed, de-slashed and persisted per device. */
  setBaseUrl: (url: string) => void;
  /** Drop the override and fall back to the host-derived default. */
  resetBaseUrl: () => void;
  /** True when a persisted override (not the host default) is active. */
  isCustomBaseUrl: boolean;
  token: string | null;
  hydrated: boolean;
  setToken: (token: string | null) => void;
  /** Persist the long-lived refresh token used for silent renewal. */
  setRefreshToken: (token: string | null) => void;
  history: HistoryEntry[];
  clearHistory: () => void;
  response: ResponseRecord | null;
  clearResponse: () => void;
  request: <T>(method: HttpMethod, path: string, body?: unknown, opts?: RequestOpts) => Promise<ApiResult<T>>;
  setUnauthorizedHandler: (handler: (() => void) | null) => void;
}

const ApiContext = createContext<ApiContextValue | null>(null);
const MAX_HISTORY = 50;

export function ApiProvider({ children }: { children: React.ReactNode }) {
  const [baseUrl, setBaseUrlState] = useState(() => defaultBaseUrl());
  const [isCustomBaseUrl, setCustomBaseUrl] = useState(false);
  const [token, setTokenState] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [response, setResponse] = useState<ResponseRecord | null>(null);

  const tokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(null);
  const baseUrlRef = useRef(baseUrl);
  const unauthorizedRef = useRef<(() => void) | null>(null);
  /** De-dupes concurrent refreshes so parallel 401s trigger a single rotation. */
  const refreshingRef = useRef<Promise<boolean> | null>(null);

  baseUrlRef.current = baseUrl;
  tokenRef.current = token;

  useEffect(() => {
    const stored = readToken();
    if (stored) setTokenState(stored);
    const storedRefresh = readRefreshToken();
    if (storedRefresh) refreshTokenRef.current = storedRefresh;
    // Restore a persisted backend override so it applies before the first poll.
    const storedUrl = readApiUrl();
    if (storedUrl) {
      setBaseUrlState(storedUrl);
      setCustomBaseUrl(true);
    }
    setHydrated(true);
  }, []);

  const setToken = useCallback((next: string | null) => {
    setTokenState(next);
    tokenRef.current = next;
    if (next) {
      writeToken(next);
    } else {
      // Signing out drops the whole session, refresh token included.
      refreshTokenRef.current = null;
      clearAuthStorage();
    }
  }, []);

  const setRefreshToken = useCallback((next: string | null) => {
    refreshTokenRef.current = next;
    if (next) writeRefreshToken(next);
  }, []);

  /**
   * Exchange the stored refresh token for a fresh access token. Returns true on
   * success. Concurrent callers share one in-flight request so a token is only
   * rotated once.
   */
  const tryRefresh = useCallback((): Promise<boolean> => {
    const refreshToken = refreshTokenRef.current;
    if (!refreshToken) return Promise.resolve(false);
    if (!refreshingRef.current) {
      refreshingRef.current = httpRequest<AuthResponse>(
        baseUrlRef.current,
        'POST',
        '/api/auth/refresh',
        { body: { refreshToken } }
      )
        .then((res) => {
          if (res.ok && res.data?.accessToken) {
            setToken(res.data.accessToken);
            if (res.data.refreshToken) setRefreshToken(res.data.refreshToken);
            return true;
          }
          return false;
        })
        .finally(() => {
          refreshingRef.current = null;
        });
    }
    return refreshingRef.current;
  }, [setToken, setRefreshToken]);

  const setBaseUrl = useCallback((next: string) => {
    const normalized = normalizeBaseUrl(next);
    if (!normalized) return;
    setBaseUrlState(normalized);
    writeApiUrl(normalized);
    setCustomBaseUrl(true);
  }, []);

  const resetBaseUrl = useCallback(() => {
    setBaseUrlState(defaultBaseUrl());
    clearApiUrl();
    setCustomBaseUrl(false);
  }, []);

  const setUnauthorizedHandler = useCallback((handler: (() => void) | null) => {
    unauthorizedRef.current = handler;
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);
  const clearResponse = useCallback(() => setResponse(null), []);

  const request = useCallback(
    async <T,>(method: HttpMethod, path: string, body?: unknown, opts: RequestOpts = {}): Promise<ApiResult<T>> => {
      const useAuth = opts.auth !== false;
      const hadToken = useAuth && Boolean(tokenRef.current);
      const run = (token: string | null) =>
        httpRequest<T>(baseUrlRef.current, method, path, { token, body });

      let result = await run(useAuth ? tokenRef.current : null);

      // The access token expired mid-session: rotate it once, then replay the
      // original request. Falls through to a 401 if refresh is not possible.
      if (result.status === 401 && hadToken && (await tryRefresh())) {
        result = await run(tokenRef.current);
      }

      const endpoint = `${method} ${path}`;
      const entry: HistoryEntry = {
        id: newId(),
        time: Date.now(),
        method,
        endpoint,
        status: result.networkError ? 'ERR' : result.status,
        ms: result.ms,
        ok: result.ok
      };
      setHistory((current) => [entry, ...current].slice(0, MAX_HISTORY));

      if (result.networkError) {
        // A failed connection is always surfaced so the user can fix the target.
        setResponse({
          label: endpoint,
          statusText: result.statusText,
          status: 0,
          ok: false,
          ms: result.ms,
          data: `${result.networkError}\n\nCheck the backend URL, CORS and that the service is running.`,
          raw: result.networkError
        });
      } else if (!opts.silent) {
        setResponse({
          label: endpoint,
          statusText: `${result.status} ${result.statusText}`.trim(),
          status: result.status,
          ok: result.ok,
          ms: result.ms,
          data: result.data,
          raw: result.raw
        });
      }

      // Still unauthorized after a refresh attempt → the session is over.
      if (result.status === 401 && hadToken) {
        unauthorizedRef.current?.();
      }

      return result;
    },
    [tryRefresh]
  );

  const value = useMemo<ApiContextValue>(
    () => ({
      baseUrl,
      setBaseUrl,
      resetBaseUrl,
      isCustomBaseUrl,
      token,
      hydrated,
      setToken,
      setRefreshToken,
      history,
      clearHistory,
      response,
      clearResponse,
      request,
      setUnauthorizedHandler
    }),
    [
      baseUrl,
      setBaseUrl,
      resetBaseUrl,
      isCustomBaseUrl,
      token,
      hydrated,
      setToken,
      setRefreshToken,
      history,
      clearHistory,
      response,
      clearResponse,
      request,
      setUnauthorizedHandler
    ]
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi(): ApiContextValue {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error('useApi must be used within an ApiProvider');
  return ctx;
}
