'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApi } from './api';
import { useToast } from './toast';
import { clearAuthStorage, readUser, writeUser } from '../storage';
import type { ApiResult, AuthResponse, LoginInput, RegisterInput, User } from '../types';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  login: (input: LoginInput) => Promise<ApiResult<AuthResponse>>;
  register: (input: RegisterInput) => Promise<ApiResult<AuthResponse>>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const api = useApi();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const logout = useCallback(() => {
    setUser(null);
    api.setToken(null);
    clearAuthStorage();
  }, [api]);

  // Keep the latest logout reachable from the 401 handler without re-registering.
  const logoutRef = useRef(logout);
  logoutRef.current = logout;
  useEffect(() => {
    api.setUnauthorizedHandler(() => logoutRef.current());
    return () => api.setUnauthorizedHandler(null);
  }, [api]);

  // Restore the session from storage and validate the token against /api/auth/me.
  useEffect(() => {
    if (!api.hydrated) return;
    const storedUser = readUser();
    if (storedUser) setUser(storedUser);
    setHydrated(true);

    if (api.token) {
      api
        .request<{ user: User }>('GET', '/api/auth/me', undefined, { silent: true })
        .then((res) => {
          if (res.ok && res.data) {
            const me = res.data.user ?? (res.data as unknown as User);
            setUser(me);
            writeUser(me);
          }
        })
        .catch(() => {
          /* keep stored session; a later 401 will clear it */
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.hydrated, api.token]);

  const persist = useCallback(
    (payload: AuthResponse) => {
      api.setToken(payload.accessToken);
      api.setRefreshToken(payload.refreshToken ?? null);
      setUser(payload.user);
      writeUser(payload.user);
    },
    [api]
  );

  const login = useCallback(
    async (input: LoginInput) => {
      const res = await api.request<AuthResponse>('POST', '/api/auth/login', input, { auth: false });
      if (res.ok && res.data) {
        persist(res.data);
        toast(`Logged in as ${res.data.user.email}`, 'success');
      }
      return res;
    },
    [api, persist, toast]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await api.request<AuthResponse>('POST', '/api/auth/register', input, { auth: false });
      if (res.ok && res.data) {
        persist(res.data);
        toast(`Account created for ${res.data.user.email}`, 'success');
      }
      return res;
    },
    [api, persist, toast]
  );

  const handleLogout = useCallback(() => {
    // Best-effort: record the logout server-side (security audit trail) before
    // the local tokens are discarded. The request captures the bearer token
    // synchronously, so clearing afterwards is safe.
    void api.request('POST', '/api/auth/logout', undefined, { silent: true }).catch(() => {});
    logout();
    toast('Logged out', 'info');
  }, [api, logout, toast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(api.token),
      hydrated,
      login,
      register,
      logout: handleLogout
    }),
    [user, api.token, hydrated, login, register, handleLogout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
