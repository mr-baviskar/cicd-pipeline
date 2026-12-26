import { describe, it, expect } from 'vitest';
import {
  ENDPOINTS,
  METHOD_FILTERS,
  filterEndpoints,
  CI_CHECKS,
  TECH_STACK,
  PIPELINE_STEPS,
  HERO_STATS,
  MARQUEE_ITEMS
} from '@/lib/landing';

describe('filterEndpoints', () => {
  it('returns every endpoint for the ALL filter', () => {
    expect(filterEndpoints(ENDPOINTS, 'ALL')).toHaveLength(ENDPOINTS.length);
  });

  it('keeps only the endpoints matching the requested method', () => {
    const gets = filterEndpoints(ENDPOINTS, 'GET');
    expect(gets.length).toBeGreaterThan(0);
    expect(gets.every((endpoint) => endpoint.method === 'GET')).toBe(true);
  });

  it('does not mutate the source list', () => {
    const before = ENDPOINTS.length;
    filterEndpoints(ENDPOINTS, 'DELETE');
    expect(ENDPOINTS).toHaveLength(before);
  });

  it('offers a filter for every method that appears in the data', () => {
    const methods = new Set(ENDPOINTS.map((endpoint) => endpoint.method));
    for (const method of methods) {
      expect(METHOD_FILTERS).toContain(method);
    }
  });
});

describe('landing content', () => {
  it('derives the hero stats from the source arrays', () => {
    const byLabel = Object.fromEntries(HERO_STATS.map((stat) => [stat.label, stat.value]));
    expect(byLabel['API endpoints']).toBe(ENDPOINTS.length);
    expect(byLabel['CI/CD gates']).toBe(CI_CHECKS.length);
    expect(byLabel['Stack layers']).toBe(TECH_STACK.length);
  });

  it('lists the pipeline stages once each, in order', () => {
    const keys = PIPELINE_STEPS.map((step) => step.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys[0]).toBe('commit');
    expect(keys[keys.length - 1]).toBe('deploy');
  });

  it('has marquee items to loop over', () => {
    expect(MARQUEE_ITEMS.length).toBeGreaterThan(0);
    expect(new Set(MARQUEE_ITEMS).size).toBe(MARQUEE_ITEMS.length);
  });
});
