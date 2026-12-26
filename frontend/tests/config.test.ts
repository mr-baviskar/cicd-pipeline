import { describe, it, expect } from 'vitest';
import {
  defaultBaseUrl,
  envLabelFor,
  docsUrl,
  isLocalHostname,
  normalizeBaseUrl,
  validateBaseUrl,
  LOCAL_API_URL,
  PROD_API_URL
} from '@/lib/config';

describe('config helpers', () => {
  it('detects local hostnames', () => {
    expect(isLocalHostname('localhost')).toBe(true);
    expect(isLocalHostname('127.0.0.1')).toBe(true);
    expect(isLocalHostname('example.com')).toBe(false);
  });

  it('resolves the default base URL per host', () => {
    expect(defaultBaseUrl('localhost')).toBe(LOCAL_API_URL);
    expect(defaultBaseUrl('127.0.0.1')).toBe(LOCAL_API_URL);
    expect(defaultBaseUrl('cicd-pipeline-frontend.vercel.app')).toBe(PROD_API_URL);
  });

  it('labels the environment from the URL', () => {
    expect(envLabelFor('http://localhost:3000')).toBe('LOCAL');
    expect(envLabelFor('http://127.0.0.1:3000')).toBe('LOCAL');
    expect(envLabelFor('https://api.example.com')).toBe('PROD');
  });

  it('builds the docs URL without duplicate slashes', () => {
    expect(docsUrl('https://api.example.com')).toBe('https://api.example.com/docs');
    expect(docsUrl('https://api.example.com/')).toBe('https://api.example.com/docs');
  });
});

describe('normalizeBaseUrl', () => {
  it('trims whitespace and trailing slashes', () => {
    expect(normalizeBaseUrl('  https://api.example.com/  ')).toBe('https://api.example.com');
    expect(normalizeBaseUrl('https://api.example.com///')).toBe('https://api.example.com');
    expect(normalizeBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
  });
});

describe('validateBaseUrl', () => {
  it('accepts http and https URLs and returns the normalized form', () => {
    expect(validateBaseUrl('https://api.example.com/')).toEqual({ ok: true, normalized: 'https://api.example.com' });
    expect(validateBaseUrl(' http://localhost:3000/ ')).toEqual({ ok: true, normalized: 'http://localhost:3000' });
  });

  it('rejects empty input', () => {
    const result = validateBaseUrl('   ');
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects non-absolute and non-http URLs', () => {
    expect(validateBaseUrl('api.example.com').ok).toBe(false);
    expect(validateBaseUrl('ftp://api.example.com').ok).toBe(false);
  });
});
