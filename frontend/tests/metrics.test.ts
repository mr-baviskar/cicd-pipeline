import { describe, it, expect } from 'vitest';
import { aggregateMetrics, emptySnapshot, histogramQuantile, parseLabels, parseMetrics } from '@/lib/metrics';

const PAYLOAD = `# HELP http_requests_total Total number of HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="GET",route="/health",status_code="200",service="cicd-backend"} 10
http_requests_total{method="GET",route="/api/tasks",status_code="200",service="cicd-backend"} 5
http_requests_total{method="GET",route="/api/tasks",status_code="500",service="cicd-backend"} 1
http_requests_total{method="POST",route="/api/auth/login",status_code="401",service="cicd-backend"} 2
# HELP http_errors_total Total number of 5xx responses
# TYPE http_errors_total counter
http_errors_total{method="GET",route="/api/tasks",status_code="500"} 1
# HELP http_active_requests In-flight requests
# TYPE http_active_requests gauge
http_active_requests 3
# HELP http_request_duration_seconds Latency
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{method="GET",route="/health",le="0.01"} 8
http_request_duration_seconds_bucket{method="GET",route="/health",le="0.05"} 10
http_request_duration_seconds_bucket{method="GET",route="/health",le="+Inf"} 10
http_request_duration_seconds_sum{method="GET",route="/health"} 0.12
http_request_duration_seconds_count{method="GET",route="/health"} 10
# TYPE nodejs_process_resident_memory_bytes gauge
nodejs_process_resident_memory_bytes 55000000
nodejs_process_cpu_seconds_total 1.5
nodejs_nodejs_heap_size_used_bytes 21000000
nodejs_nodejs_heap_size_total_bytes 40000000
nodejs_nodejs_eventloop_lag_seconds 0.005
nodejs_nodejs_gc_duration_seconds_count{gc="minor"} 4
nodejs_nodejs_gc_duration_seconds_sum{gc="minor"} 0.02
tasks_records_total{status="todo"} 3
tasks_records_total{status="done"} 7
tasks_created_total 12
`;

describe('parseLabels', () => {
  it('parses key/value pairs', () => {
    expect(parseLabels('method="GET",route="/health"')).toEqual({ method: 'GET', route: '/health' });
  });

  it('handles escaped quotes inside a value', () => {
    expect(parseLabels('label="a\\"b"')).toEqual({ label: 'a"b' });
  });
});

describe('parseMetrics', () => {
  it('skips HELP/TYPE comments and blank lines', () => {
    const samples = parseMetrics(PAYLOAD);
    expect(samples.every((s) => !s.name.startsWith('#'))).toBe(true);
    expect(samples.find((s) => s.name === 'http_active_requests')?.value).toBe(3);
  });

  it('parses label sets and numeric values', () => {
    const samples = parseMetrics('http_requests_total{method="GET",route="/x",status_code="200"} 7\n');
    expect(samples).toHaveLength(1);
    expect(samples[0]).toMatchObject({ name: 'http_requests_total', value: 7 });
    expect(samples[0].labels.status_code).toBe('200');
  });

  it('returns an empty array for empty input', () => {
    expect(parseMetrics('')).toEqual([]);
  });
});

describe('histogramQuantile', () => {
  it('interpolates within a bucket', () => {
    const buckets = [
      { le: 0.01, count: 8 },
      { le: 0.05, count: 10 },
      { le: Infinity, count: 10 }
    ];
    expect(histogramQuantile(buckets, 0.5)).toBeCloseTo(0.00625, 5);
    expect(histogramQuantile(buckets, 0.95)).toBeCloseTo(0.04, 5);
  });

  it('returns null without observations', () => {
    expect(histogramQuantile([], 0.5)).toBeNull();
    expect(histogramQuantile([{ le: Infinity, count: 0 }], 0.5)).toBeNull();
  });
});

describe('aggregateMetrics', () => {
  const snap = aggregateMetrics(parseMetrics(PAYLOAD));

  it('marks the snapshot as available', () => {
    expect(snap.available).toBe(true);
  });

  it('splits requests into status classes and totals them', () => {
    expect(snap.requests.total).toBe(18);
    expect(snap.requests.success).toBe(15);
    expect(snap.requests.clientError).toBe(2);
    expect(snap.requests.serverError).toBe(1);
    expect(snap.errorRate).toBeCloseTo(1 / 18, 5);
    expect(snap.httpErrorsTotal).toBe(1);
  });

  it('reads the in-flight gauge', () => {
    expect(snap.inFlight).toBe(3);
  });

  it('computes latency statistics from the histogram', () => {
    expect(snap.latency.total).toBe(10);
    expect(snap.latency.avgMs).toBeCloseTo(12, 5);
    expect(snap.latency.p50Ms).toBeCloseTo(6.25, 5);
    expect(snap.latency.p95Ms).toBeCloseTo(40, 5);
  });

  it('groups request counts by route, busiest first', () => {
    expect(snap.routes[0].route).toBe('/health');
    expect(snap.routes[0].count).toBe(10);
    expect(snap.routes[0].avgMs).toBeCloseTo(12, 5);
    const tasks = snap.routes.find((r) => r.route === '/api/tasks');
    expect(tasks?.count).toBe(6);
    expect(tasks?.errors).toBe(1);
  });

  it('reads process runtime metrics', () => {
    expect(snap.process.rssBytes).toBe(55_000_000);
    expect(snap.process.heapUsedBytes).toBe(21_000_000);
    expect(snap.process.heapTotalBytes).toBe(40_000_000);
    expect(snap.process.cpuSeconds).toBeCloseTo(1.5, 5);
    expect(snap.process.eventLoopLagMs).toBeCloseTo(5, 5);
    expect(snap.process.gcCount).toBe(4);
    expect(snap.process.gcPauseMs).toBeCloseTo(20, 5);
  });

  it('reads business metrics', () => {
    expect(snap.business.tasksTotal).toBe(10);
    expect(snap.business.tasksByStatus).toEqual({ todo: 3, done: 7 });
    expect(snap.business.tasksCreatedTotal).toBe(12);
  });

  it('returns an empty snapshot when no metrics are present', () => {
    const empty = aggregateMetrics([]);
    expect(empty.available).toBe(false);
    expect(empty.requests.total).toBe(0);
    expect(empty.routes).toEqual([]);
    expect(empty.latency.avgMs).toBeNull();
  });
});

describe('emptySnapshot', () => {
  it('has a zeroed shape', () => {
    const s = emptySnapshot();
    expect(s.requests.total).toBe(0);
    expect(s.errorRate).toBe(0);
    expect(s.inFlight).toBeNull();
    expect(s.process.rssBytes).toBeNull();
  });
});
