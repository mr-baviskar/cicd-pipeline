import { describe, it, expect, vi } from 'vitest';
import { request, extractErrorMessage } from '@/lib/http';

function jsonResponse(body: unknown, status = 200, statusText = 'OK'): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    text: async () => JSON.stringify(body)
  } as unknown as Response;
}

describe('request()', () => {
  it('parses a JSON body and reports success', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ status: 'ok' })) as unknown as typeof fetch;
    const res = await request('http://api.test', 'GET', '/health', { fetchImpl });
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
    expect(res.data).toEqual({ status: 'ok' });
    expect(res.networkError).toBeUndefined();
  });

  it('returns plain text bodies verbatim (e.g. /metrics)', async () => {
    const fetchImpl = (async () =>
      ({ ok: true, status: 200, statusText: 'OK', text: async () => 'http_requests_total 42\n' }) as unknown as Response) as typeof fetch;
    const res = await request('http://api.test', 'GET', '/metrics', { fetchImpl });
    expect(res.data).toBe('http_requests_total 42\n');
  });

  it('attaches the bearer token when provided', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({})) as unknown as typeof fetch;
    await request('http://api.test', 'GET', '/api/tasks', { token: 'abc123', fetchImpl });
    const init = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc123');
  });

  it('sets Content-Type and serialises the body for writes', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 201)) as unknown as typeof fetch;
    await request('http://api.test', 'POST', '/api/tasks', { body: { title: 'x' }, fetchImpl });
    const init = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ title: 'x' }));
  });

  it('reports network failures without throwing', async () => {
    const fetchImpl = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    const res = await request('http://api.test', 'GET', '/health', { fetchImpl });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(0);
    expect(res.networkError).toContain('Failed to fetch');
  });

  it('normalises a trailing slash on the base URL', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({})) as unknown as typeof fetch;
    await request('http://api.test/', 'GET', '/health', { fetchImpl });
    expect((fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0]).toBe(
      'http://api.test/health'
    );
  });
});

describe('extractErrorMessage()', () => {
  it('reads the nested error message shape', () => {
    expect(extractErrorMessage({ error: { message: 'Bad request' } })).toBe('Bad request');
  });

  it('falls back to a generic message', () => {
    expect(extractErrorMessage(null)).toBe('Request failed.');
    expect(extractErrorMessage({})).toBe('Request failed.');
  });
});
