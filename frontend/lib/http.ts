import type { ApiResult, HttpMethod } from './types';

export interface RequestOptions {
  token?: string | null;
  body?: unknown;
  /** Override fetch (used by tests). */
  fetchImpl?: typeof fetch;
}

/** Extract the human-readable message from the API's `{ error: { message } }` shape. */
export function extractErrorMessage(data: unknown): string {
  const payload = data as { error?: { message?: string; details?: unknown }; message?: string } | null;
  if (payload?.error?.message) return payload.error.message;
  if (payload?.error?.details) return JSON.stringify(payload.error.details);
  if (payload?.message) return payload.message;
  return 'Request failed.';
}

/**
 * Low-level fetch wrapper. Never throws — network failures are reported via the
 * `networkError` field so callers can render a proper error state. Records
 * latency and the raw body for the response viewer.
 */
export async function request<T>(
  baseUrl: string,
  method: HttpMethod,
  path: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  const doFetch = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const res = await doFetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
    const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started);
    const raw = await res.text();
    let data: unknown = null;
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
    }
    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      ms,
      data: (data as T) ?? null,
      raw
    };
  } catch (err) {
    const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started);
    const error = err as Error;
    return {
      ok: false,
      status: 0,
      statusText: 'Connection Failed',
      ms,
      data: null,
      raw: `${error.name}: ${error.message}`,
      networkError: `${error.name}: ${error.message}`
    };
  }
}
