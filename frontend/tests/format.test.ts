import { describe, it, expect } from 'vitest';
import { fmtUptime, fmtDate, fmtDateTime, fmtTime, formatNumber, fmtMs } from '@/lib/format';

describe('format helpers', () => {
  it('fmtUptime renders seconds, minutes and hours', () => {
    expect(fmtUptime(45)).toBe('45s');
    expect(fmtUptime(90)).toBe('1m');
    expect(fmtUptime(3600)).toBe('1h 0m');
    expect(fmtUptime(7325)).toBe('2h 2m');
  });

  it('fmtUptime guards against invalid values', () => {
    expect(fmtUptime(Number.NaN)).toBe('-');
    expect(fmtUptime(-5)).toBe('-');
  });

  it('fmtDate returns a hyphen for empty or invalid input', () => {
    expect(fmtDate(null)).toBe('-');
    expect(fmtDate(undefined)).toBe('-');
    expect(fmtDate('not-a-date')).toBe('-');
  });

  it('fmtDate renders a readable date', () => {
    expect(fmtDate('2024-03-15T00:00:00.000Z')).toMatch(/2024/);
  });

  it('fmtDateTime and fmtTime handle invalid input', () => {
    expect(fmtDateTime('nope')).toBe('-');
    expect(typeof fmtTime(Date.now())).toBe('string');
  });

  it('formatNumber rounds and groups digits', () => {
    expect(formatNumber(1234.6)).toBe('1,235');
  });

  it('fmtMs appends the unit', () => {
    expect(fmtMs(12.4)).toBe('12ms');
  });
});
