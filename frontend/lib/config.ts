// Environment-independent configuration. The backend target defaults to the
// current host (localhost → local API, anything else → the production
// deployment) but a DevOps engineer can override it at runtime from the
// Endpoint page — the override is persisted per-device in localStorage.

export const GITHUB_URL = 'https://github.com/mr-baviskar/cicd-pipeline';
export const AUTHOR_NAME = 'Yash Baviskar';
export const AUTHOR_URL = 'https://github.com/mr-baviskar';

export const SERVICE_VERSION = '1.0.0';

export const TOKEN_KEY = 'devsecops.token';
export const REFRESH_KEY = 'devsecops.refreshToken';
export const USER_KEY = 'devsecops.user';
export const THEME_KEY = 'devsecops.theme';
export const API_URL_KEY = 'devsecops.apiUrl';
export const CONSENT_KEY = 'devsecops.cookieConsent';

export const LOCAL_API_URL = 'http://localhost:3000';
export const PROD_API_URL = 'https://cicd-pipeline-backend.vercel.app';

export function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

/** Resolve the default backend base URL for the current host. */
export function defaultBaseUrl(hostname: string = typeof window === 'undefined' ? '' : window.location.hostname): string {
  return isLocalHostname(hostname) ? LOCAL_API_URL : PROD_API_URL;
}

export function envLabelFor(url: string): 'LOCAL' | 'PROD' {
  return url.includes('localhost') || url.includes('127.0.0.1') ? 'LOCAL' : 'PROD';
}

export function docsUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/docs`;
}

/** Trim surrounding whitespace and any trailing slashes from a base URL. */
export function normalizeBaseUrl(input: string): string {
  return input.trim().replace(/\/+$/, '');
}

export interface BaseUrlValidation {
  ok: boolean;
  /** The cleaned URL (trimmed, without trailing slashes) — safe to persist. */
  normalized: string;
  /** Present only when `ok` is false. */
  error?: string;
}

/**
 * Validate a user-entered backend base URL. Requires an absolute http(s) URL
 * so requests have an origin and CORS can be reasoned about.
 */
export function validateBaseUrl(input: string): BaseUrlValidation {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, normalized: '', error: 'Enter the backend URL.' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, normalized: trimmed, error: 'Enter a valid absolute URL, e.g. https://api.example.com.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, normalized: trimmed, error: 'Only http:// and https:// URLs are supported.' };
  }
  return { ok: true, normalized: normalizeBaseUrl(trimmed) };
}
