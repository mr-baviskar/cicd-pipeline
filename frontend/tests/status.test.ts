import { describe, it, expect } from 'vitest';
import {
  httpTone,
  httpLabel,
  latencyLevel,
  latencyLabel,
  latencyTone,
  STATUS_META,
  PRIORITY_META,
  STATUS_ICON,
  PRIORITY_ICON
} from '@/lib/status';

describe('http helpers', () => {
  it('maps status codes to tones', () => {
    expect(httpTone(200)).toBe('success');
    expect(httpTone(204)).toBe('success');
    expect(httpTone(301)).toBe('info');
    expect(httpTone(404)).toBe('warning');
    expect(httpTone(500)).toBe('danger');
    expect(httpTone('ERR')).toBe('danger');
  });

  it('labels status codes', () => {
    expect(httpLabel(200)).toBe('200');
    expect(httpLabel('ERR')).toBe('ERR');
  });
});

describe('latency helpers', () => {
  it('classifies latency levels', () => {
    expect(latencyLevel(120)).toBe('good');
    expect(latencyLevel(500)).toBe('warn');
    expect(latencyLevel(1500)).toBe('bad');
  });

  it('provides human labels', () => {
    expect(latencyLabel(120)).toBe('Fast');
    expect(latencyLabel(500)).toBe('Acceptable');
    expect(latencyLabel(1500)).toBe('Slow');
  });

  it('maps levels to tones', () => {
    expect(latencyTone(120)).toBe('success');
    expect(latencyTone(500)).toBe('warning');
    expect(latencyTone(1500)).toBe('danger');
  });
});

describe('status metadata completeness', () => {
  it('defines a label, tone and icon for every task status', () => {
    for (const key of Object.keys(STATUS_META) as (keyof typeof STATUS_META)[]) {
      expect(STATUS_META[key].label).toBeTruthy();
      expect(STATUS_META[key].tone).toBeTruthy();
      expect(STATUS_ICON[key]).toBeTruthy();
    }
  });

  it('defines a label, tone and icon for every priority', () => {
    for (const key of Object.keys(PRIORITY_META) as (keyof typeof PRIORITY_META)[]) {
      expect(PRIORITY_META[key].label).toBeTruthy();
      expect(PRIORITY_META[key].tone).toBeTruthy();
      expect(PRIORITY_ICON[key]).toBeTruthy();
    }
  });
});
