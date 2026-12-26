import type { ResponseRecord, User } from './types';
import { TOKEN_KEY, REFRESH_KEY, USER_KEY, API_URL_KEY, CONSENT_KEY } from './config';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function safeStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readToken(): string | null {
  return safeStorage()?.getItem(TOKEN_KEY) ?? null;
}

export function writeToken(token: string): void {
  safeStorage()?.setItem(TOKEN_KEY, token);
}

/** The long-lived refresh token used to silently renew an expired access token. */
export function readRefreshToken(): string | null {
  return safeStorage()?.getItem(REFRESH_KEY) ?? null;
}

export function writeRefreshToken(token: string): void {
  safeStorage()?.setItem(REFRESH_KEY, token);
}

export function readUser(): User | null {
  const raw = safeStorage()?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function writeUser(user: User): void {
  safeStorage()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthStorage(): void {
  const storage = safeStorage();
  storage?.removeItem(TOKEN_KEY);
  storage?.removeItem(REFRESH_KEY);
  storage?.removeItem(USER_KEY);
}

/** Persisted backend URL override, or null when the host default is in use. */
export function readApiUrl(): string | null {
  const value = safeStorage()?.getItem(API_URL_KEY);
  return value && value.trim() ? value : null;
}

export function writeApiUrl(url: string): void {
  safeStorage()?.setItem(API_URL_KEY, url);
}

export function clearApiUrl(): void {
  safeStorage()?.removeItem(API_URL_KEY);
}

export type CookieConsent = 'all' | 'essential';

/** The visitor's stored cookie choice, or null when they have not decided yet. */
export function readCookieConsent(): CookieConsent | null {
  const value = safeStorage()?.getItem(CONSENT_KEY);
  return value === 'all' || value === 'essential' ? value : null;
}

export function writeCookieConsent(value: CookieConsent): void {
  safeStorage()?.setItem(CONSENT_KEY, value);
}

/** Copy text to the clipboard with an execCommand fallback for older browsers. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function recordToRaw(record: ResponseRecord): string {
  return record.raw;
}
