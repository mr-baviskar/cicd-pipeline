import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  readToken,
  writeToken,
  readRefreshToken,
  writeRefreshToken,
  readUser,
  writeUser,
  clearAuthStorage,
  readApiUrl,
  writeApiUrl,
  clearApiUrl,
  copyText,
  recordToRaw
} from '@/lib/storage';
import { TOKEN_KEY, REFRESH_KEY, USER_KEY, API_URL_KEY } from '@/lib/config';
import type { ResponseRecord } from '@/lib/types';

describe('auth storage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips the token', () => {
    writeToken('tok-123');
    expect(localStorage.getItem(TOKEN_KEY)).toBe('tok-123');
    expect(readToken()).toBe('tok-123');
  });

  it('round-trips the refresh token', () => {
    writeRefreshToken('refresh-123');
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-123');
    expect(readRefreshToken()).toBe('refresh-123');
  });

  it('round-trips the user', () => {
    writeUser({ id: '1', email: 'user@example.com' });
    expect(readUser()).toEqual({ id: '1', email: 'user@example.com' });
  });

  it('returns null for corrupt user JSON', () => {
    localStorage.setItem(USER_KEY, '{not json');
    expect(readUser()).toBeNull();
  });

  it('clears the token, refresh token and user together', () => {
    writeToken('t');
    writeRefreshToken('r');
    writeUser({ id: '1', email: 'a@b.c' });
    clearAuthStorage();
    expect(readToken()).toBeNull();
    expect(readRefreshToken()).toBeNull();
    expect(readUser()).toBeNull();
  });
});

describe('api url storage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips the override', () => {
    writeApiUrl('https://api.example.com');
    expect(localStorage.getItem(API_URL_KEY)).toBe('https://api.example.com');
    expect(readApiUrl()).toBe('https://api.example.com');
  });

  it('returns null when unset or blank', () => {
    expect(readApiUrl()).toBeNull();
    localStorage.setItem(API_URL_KEY, '   ');
    expect(readApiUrl()).toBeNull();
  });

  it('clears the override', () => {
    writeApiUrl('https://api.example.com');
    clearApiUrl();
    expect(readApiUrl()).toBeNull();
  });
});

describe('copyText', () => {
  it('uses the async clipboard API when available', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const ok = await copyText('hello');
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });
});

describe('recordToRaw', () => {
  it('returns the raw body', () => {
    const record: ResponseRecord = {
      label: 'GET /health',
      statusText: '200 OK',
      status: 200,
      ok: true,
      ms: 12,
      data: { status: 'ok' },
      raw: '{"status":"ok"}'
    };
    expect(recordToRaw(record)).toBe('{"status":"ok"}');
  });
});

describe('parseRequestsTotal', () => {
  it('extracts the request counter from Prometheus text', async () => {
    const { parseRequestsTotal } = await import('@/hooks/useHealth');
    expect(parseRequestsTotal('http_requests_total 1234\n')).toBe(1234);
    expect(parseRequestsTotal('http_requests_total{method="GET"} 7.8\n')).toBe(8);
    expect(parseRequestsTotal('no metric here')).toBeNull();
  });
});
