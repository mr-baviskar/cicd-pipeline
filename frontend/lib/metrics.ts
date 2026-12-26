// Pure parser + aggregations for the Prometheus text exposition served at
// GET /metrics. No React, no DOM — fully unit-testable.
//
// The backend (see backend/src/metrics.js) exposes RED metrics
// (http_requests_total / http_errors_total / http_request_duration_seconds),
// Node runtime metrics (nodejs_* default metrics) and business gauges
// (tasks_records_total / tasks_created_total). This module turns the raw text
// into the shapes the Metrics dashboard renders.

export interface MetricSample {
  name: string;
  labels: Record<string, string>;
  value: number;
}

export interface StatusBreakdown {
  total: number;
  /** 2xx */
  success: number;
  /** 3xx */
  redirect: number;
  /** 4xx */
  clientError: number;
  /** 5xx */
  serverError: number;
  other: number;
}

export interface LatencyStats {
  /** Total observations (histogram count). */
  total: number;
  avgMs: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
  p99Ms: number | null;
}

export interface RouteStat {
  method: string;
  route: string;
  count: number;
  errors: number;
  avgMs: number | null;
}

export interface ProcessStats {
  rssBytes: number | null;
  heapUsedBytes: number | null;
  heapTotalBytes: number | null;
  externalBytes: number | null;
  /** Cumulative CPU time in seconds (nodejs_process_cpu_seconds_total). */
  cpuSeconds: number | null;
  eventLoopLagMs: number | null;
  gcCount: number | null;
  gcPauseMs: number | null;
}

export interface BusinessStats {
  tasksByStatus: Record<string, number>;
  tasksTotal: number;
  tasksCreatedTotal: number | null;
}

export interface MetricsSnapshot {
  /** True when at least one application/runtime metric could be read. */
  available: boolean;
  requests: StatusBreakdown;
  httpErrorsTotal: number;
  /** serverError / total, in the range 0..1. */
  errorRate: number;
  inFlight: number | null;
  latency: LatencyStats;
  routes: RouteStat[];
  process: ProcessStats;
  business: BusinessStats;
}

/** Parse the label set between the braces of a Prometheus sample. */
export function parseLabels(input: string): Record<string, string> {
  const labels: Record<string, string> = {};
  let i = 0;
  while (i < input.length) {
    while (input[i] === ',' || input[i] === ' ') i++;
    if (i >= input.length) break;

    let key = '';
    while (i < input.length && input[i] !== '=') {
      key += input[i];
      i++;
    }
    if (input[i] !== '=') break;
    i++; // skip '='
    if (input[i] !== '"') break;
    i++; // skip opening quote

    let value = '';
    while (i < input.length && input[i] !== '"') {
      if (input[i] === '\\' && i + 1 < input.length) {
        i++;
        value += input[i];
      } else {
        value += input[i];
      }
      i++;
    }
    i++; // skip closing quote
    labels[key.trim()] = value;
  }
  return labels;
}

function parseLine(line: string): MetricSample | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  let name: string;
  let rest: string;
  let labels: Record<string, string> = {};

  const brace = trimmed.indexOf('{');
  if (brace !== -1) {
    const close = trimmed.indexOf('}', brace);
    if (close === -1) return null;
    name = trimmed.slice(0, brace).trim();
    labels = parseLabels(trimmed.slice(brace + 1, close));
    rest = trimmed.slice(close + 1).trim();
  } else {
    const space = trimmed.indexOf(' ');
    if (space === -1) return null;
    name = trimmed.slice(0, space).trim();
    rest = trimmed.slice(space + 1).trim();
  }

  const value = Number(rest.split(/\s+/)[0]);
  if (!name || !Number.isFinite(value)) return null;
  return { name, labels, value };
}

/** Parse a Prometheus text exposition payload into flat samples. */
export function parseMetrics(text: string): MetricSample[] {
  const samples: MetricSample[] = [];
  for (const line of text.split('\n')) {
    const sample = parseLine(line);
    if (sample) samples.push(sample);
  }
  return samples;
}

function statusClass(code: number): Exclude<keyof StatusBreakdown, 'total' | 'other'> | 'other' {
  if (code >= 200 && code < 300) return 'success';
  if (code >= 300 && code < 400) return 'redirect';
  if (code >= 400 && code < 500) return 'clientError';
  if (code >= 500) return 'serverError';
  return 'other';
}

/**
 * Estimate a quantile from cumulative histogram buckets using the standard
 * Prometheus linear-interpolation method. Buckets must contain an `Infinity`
 * upper bound (the `+Inf` bucket) to anchor the total.
 */
export function histogramQuantile(buckets: { le: number; count: number }[], q: number): number | null {
  if (!buckets.length) return null;
  const sorted = [...buckets].sort((a, b) => a.le - b.le);
  const total = sorted[sorted.length - 1].count;
  if (!(total > 0)) return null;

  const rank = q * total;
  let prev = { le: 0, count: 0 };
  for (const bucket of sorted) {
    if (bucket.count >= rank) {
      if (!Number.isFinite(bucket.le)) return prev.le;
      const span = bucket.count - prev.count;
      if (span <= 0) return bucket.le;
      const frac = (rank - prev.count) / span;
      return prev.le + frac * (bucket.le - prev.le);
    }
    prev = bucket;
  }
  return Number.isFinite(sorted[sorted.length - 1].le) ? sorted[sorted.length - 1].le : null;
}

export function emptySnapshot(): MetricsSnapshot {
  return {
    available: false,
    requests: { total: 0, success: 0, redirect: 0, clientError: 0, serverError: 0, other: 0 },
    httpErrorsTotal: 0,
    errorRate: 0,
    inFlight: null,
    latency: { total: 0, avgMs: null, p50Ms: null, p95Ms: null, p99Ms: null },
    routes: [],
    process: {
      rssBytes: null,
      heapUsedBytes: null,
      heapTotalBytes: null,
      externalBytes: null,
      cpuSeconds: null,
      eventLoopLagMs: null,
      gcCount: null,
      gcPauseMs: null
    },
    business: { tasksByStatus: {}, tasksTotal: 0, tasksCreatedTotal: null }
  };
}

/** Turn parsed samples into the dashboard snapshot. */
export function aggregateMetrics(samples: MetricSample[]): MetricsSnapshot {
  const snap = emptySnapshot();

  const routeCounts = new Map<string, RouteStat>();
  const routeLatencySum = new Map<string, number>();
  const routeLatencyCount = new Map<string, number>();
  const buckets = new Map<number, number>();
  let latencySumSec = 0;
  let latencyCount = 0;
  let sawHttp = false;

  for (const s of samples) {
    const key = `${s.labels.method ?? 'GET'} ${s.labels.route ?? '/'}`;
    const name = s.name;

    if (name === 'http_requests_total') {
      sawHttp = true;
      const code = Number(s.labels.status_code);
      snap.requests[statusClass(code)] += s.value;
      snap.requests.total += s.value;
      const stat =
        routeCounts.get(key) ??
        { method: s.labels.method ?? 'GET', route: s.labels.route ?? '/', count: 0, errors: 0, avgMs: null };
      stat.count += s.value;
      if (code >= 500) stat.errors += s.value;
      routeCounts.set(key, stat);
    } else if (name === 'http_errors_total') {
      snap.httpErrorsTotal += s.value;
    } else if (name === 'http_active_requests') {
      snap.inFlight = (snap.inFlight ?? 0) + s.value;
    } else if (name === 'http_request_duration_seconds_bucket') {
      const le = s.labels.le === '+Inf' ? Infinity : Number(s.labels.le);
      buckets.set(le, (buckets.get(le) ?? 0) + s.value);
      if (!routeCounts.has(key)) {
        routeCounts.set(key, {
          method: s.labels.method ?? 'GET',
          route: s.labels.route ?? '/',
          count: 0,
          errors: 0,
          avgMs: null
        });
      }
    } else if (name === 'http_request_duration_seconds_sum') {
      latencySumSec += s.value;
      routeLatencySum.set(key, (routeLatencySum.get(key) ?? 0) + s.value);
    } else if (name === 'http_request_duration_seconds_count') {
      latencyCount += s.value;
      routeLatencyCount.set(key, (routeLatencyCount.get(key) ?? 0) + s.value);
    } else if (name === 'tasks_records_total') {
      const status = s.labels.status ?? 'unknown';
      snap.business.tasksByStatus[status] = (snap.business.tasksByStatus[status] ?? 0) + s.value;
      snap.business.tasksTotal += s.value;
    } else if (name === 'tasks_created_total') {
      snap.business.tasksCreatedTotal = (snap.business.tasksCreatedTotal ?? 0) + s.value;
    }
    // Node runtime metrics. prom-client's default-metrics `prefix` is applied
    // on top of the already-prefixed names, so this deployment emits e.g.
    // `nodejs_nodejs_heap_size_used_bytes`. Suffix matching tolerates either
    // the single- or double-prefixed spelling.
    else if (name.endsWith('nodejs_process_resident_memory_bytes')) {
      snap.process.rssBytes = s.value;
    } else if (name.endsWith('nodejs_heap_size_used_bytes')) {
      snap.process.heapUsedBytes = s.value;
    } else if (name.endsWith('nodejs_heap_size_total_bytes')) {
      snap.process.heapTotalBytes = s.value;
    } else if (name.endsWith('nodejs_external_memory_bytes')) {
      snap.process.externalBytes = s.value;
    } else if (name.endsWith('nodejs_process_cpu_seconds_total')) {
      snap.process.cpuSeconds = s.value;
    } else if (name.endsWith('nodejs_eventloop_lag_seconds')) {
      snap.process.eventLoopLagMs = s.value * 1000;
    } else if (name.endsWith('nodejs_gc_duration_seconds_count')) {
      snap.process.gcCount = (snap.process.gcCount ?? 0) + s.value;
    } else if (name.endsWith('nodejs_gc_duration_seconds_sum')) {
      snap.process.gcPauseMs = (snap.process.gcPauseMs ?? 0) + s.value * 1000;
    }
  }

  const bucketList = [...buckets.entries()].map(([le, count]) => ({ le, count }));
  snap.latency = {
    total: latencyCount,
    avgMs: latencyCount > 0 ? (latencySumSec / latencyCount) * 1000 : null,
    p50Ms: scaleMs(histogramQuantile(bucketList, 0.5)),
    p95Ms: scaleMs(histogramQuantile(bucketList, 0.95)),
    p99Ms: scaleMs(histogramQuantile(bucketList, 0.99))
  };

  snap.routes = [...routeCounts.values()]
    .map((stat) => {
      const sum = routeLatencySum.get(`${stat.method} ${stat.route}`);
      const count = routeLatencyCount.get(`${stat.method} ${stat.route}`) ?? 0;
      return { ...stat, avgMs: sum != null && count > 0 ? (sum / count) * 1000 : null };
    })
    .sort((a, b) => b.count - a.count);

  snap.errorRate = snap.requests.total > 0 ? snap.requests.serverError / snap.requests.total : 0;
  snap.available =
    sawHttp ||
    bucketList.length > 0 ||
    snap.process.rssBytes != null ||
    Object.keys(snap.business.tasksByStatus).length > 0;

  return snap;
}

function scaleMs(seconds: number | null): number | null {
  return seconds == null ? null : seconds * 1000;
}
