'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Alert, EmptyState, SkeletonLine } from '@/components/ui/Feedback';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { MethodTag } from '@/components/ui/StatusTag';
import { useApi } from '@/lib/providers/api';
import { useMetrics } from '@/hooks/useMetrics';
import { formatBytes, formatNumber, formatPercent, fmtTime } from '@/lib/format';
import { STATUS_META, latencyTone } from '@/lib/status';
import type { TaskStatus, Tone } from '@/lib/types';
import styles from './metrics.module.css';

function Bar({ ratio, tone }: { ratio: number; tone: Tone }) {
  const width = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <span className={styles.barTrack} aria-hidden="true">
      <span className={`${styles.bar} ${styles[`bar_${tone}`]}`} style={{ width: `${width}%` }} />
    </span>
  );
}

function Kpi({
  label,
  icon,
  tone,
  value,
  note,
  loading
}: {
  label: string;
  icon: string;
  tone: Tone;
  value: React.ReactNode;
  note: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <article className={styles.kpi} aria-label={label}>
      <div className={styles.kpiLabel}>
        <span className={`${styles.kpiIcon} ${styles[`tone_${tone}`]}`}>
          <Icon name={icon} size={15} />
        </span>
        {label}
      </div>
      <div className={styles.kpiValue}>{loading ? <SkeletonLine width="60%" /> : value}</div>
      <div className={styles.kpiNote}>{loading ? <SkeletonLine width="40%" /> : note}</div>
    </article>
  );
}

function StatRow({ label, value, ratio, tone }: { label: React.ReactNode; value: React.ReactNode; ratio: number; tone: Tone }) {
  return (
    <div className={styles.statRow}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      <Bar ratio={ratio} tone={tone} />
    </div>
  );
}

function lagTone(ms: number | null): Tone {
  if (ms == null) return 'neutral';
  if (ms < 10) return 'success';
  if (ms < 50) return 'warning';
  return 'danger';
}

export default function MetricsPage() {
  const api = useApi();
  const { snapshot, online, latency, lastUpdated, loading, refreshing, refresh } = useMetrics();
  const { requests, latency: lat, process: proc, business } = snapshot;

  const errTone: Tone =
    requests.total === 0 ? 'neutral' : snapshot.errorRate >= 0.05 ? 'danger' : snapshot.errorRate > 0 ? 'warning' : 'success';
  const p95Tone: Tone = lat.p95Ms != null ? latencyTone(lat.p95Ms) : 'neutral';
  const avgTone: Tone = lat.avgMs != null ? latencyTone(lat.avgMs) : 'neutral';

  const latMax = Math.max(lat.p50Ms ?? 0, lat.p95Ms ?? 0, lat.p99Ms ?? 0, lat.avgMs ?? 0, 1);
  const heapRatio = proc.heapUsedBytes != null && proc.heapTotalBytes ? proc.heapUsedBytes / proc.heapTotalBytes : 0;

  const showContent = online !== false;

  return (
    <>
      <PageHeader
        title="Metrics"
        subtitle="Prometheus metrics scraped every 15s: traffic, latency, runtime and business signals."
        actions={
          <>
            <span className={styles.lastUpdated} aria-live="polite">
              <span
                className={`${styles.pulse} ${online === null ? styles.pulsePending : online ? styles.pulseOk : styles.pulseErr}`}
                aria-hidden="true"
              />
              {lastUpdated ? `Last scrape ${fmtTime(lastUpdated)}` : 'Waiting for first scrape…'}
            </span>
            <a
              className={styles.rawLink}
              href={`${api.baseUrl.replace(/\/+$/, '')}/metrics`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="externalLink" size={15} />
              Raw
            </a>
            <Button variant="primary" onClick={refresh} loading={refreshing}>
              <Icon name="refresh" size={16} />
              Refresh
            </Button>
          </>
        }
      />

      {online === false && (
        <Alert kind="error" className={styles.notice}>
          <span className={styles.noticeBody}>
            <span>
              Could not reach <span className="mono">/metrics</span>. The backend may be offline.
            </span>
            <Button size="sm" variant="secondary" onClick={refresh}>
              Retry
            </Button>
          </span>
        </Alert>
      )}

      {showContent && !loading && !snapshot.available && (
        <Card>
          <CardBody>
            <EmptyState
              icon="activity"
              title="No metrics exposed"
              text="The backend responded but returned no application metrics. Ensure METRICS_ENABLED is true on the server."
              action={
                <Button variant="secondary" onClick={refresh}>
                  Recheck
                </Button>
              }
            />
          </CardBody>
        </Card>
      )}

      {showContent && (loading || snapshot.available) && (
        <>
          <section className={styles.kpis} aria-label="Key metrics">
            <Kpi
              label="Total requests"
              icon="activity"
              tone="neutral"
              loading={loading}
              value={<AnimatedNumber value={requests.total} format={formatNumber} className={styles.mono} />}
              note={`${formatNumber(requests.success)} succeeded`}
            />
            <Kpi
              label="Error rate"
              icon="alertTriangle"
              tone={errTone}
              loading={loading}
              value={<span className={styles.mono}>{formatPercent(snapshot.errorRate)}</span>}
              note={`${formatNumber(requests.serverError)} × 5xx`}
            />
            <Kpi
              label="p95 latency"
              icon="clock"
              tone={p95Tone}
              loading={loading}
              value={<AnimatedNumber value={lat.p95Ms} format={(v) => `${Math.round(v)}ms`} className={styles.mono} />}
              note={lat.avgMs != null ? `avg ${Math.round(lat.avgMs)}ms` : '-'}
            />
            <Kpi
              label="Avg latency"
              icon="bolt"
              tone={avgTone}
              loading={loading}
              value={<AnimatedNumber value={lat.avgMs} format={(v) => `${Math.round(v)}ms`} className={styles.mono} />}
              note={`${formatNumber(lat.total)} samples`}
            />
            <Kpi
              label="In-flight"
              icon="activity"
              tone="info"
              loading={loading}
              value={<AnimatedNumber value={snapshot.inFlight} format={formatNumber} className={styles.mono} />}
              note="concurrent"
            />
            <Kpi
              label="Tasks tracked"
              icon="list"
              tone="accent"
              loading={loading}
              value={<AnimatedNumber value={business.tasksTotal} format={formatNumber} className={styles.mono} />}
              note={business.tasksCreatedTotal != null ? `${formatNumber(business.tasksCreatedTotal)} created` : '-'}
            />
          </section>

          <div className={styles.columns}>
            <Card>
              <CardHead title="Response classes" icon={<Icon name="grid" size={16} />} subtitle={formatNumber(requests.total)} />
              <CardBody>
                <div className={styles.statList}>
                  <StatRow
                    label={<Badge tone="success">2xx</Badge>}
                    value={formatNumber(requests.success)}
                    ratio={requests.total ? requests.success / requests.total : 0}
                    tone="success"
                  />
                  <StatRow
                    label={<Badge tone="info">3xx</Badge>}
                    value={formatNumber(requests.redirect)}
                    ratio={requests.total ? requests.redirect / requests.total : 0}
                    tone="info"
                  />
                  <StatRow
                    label={<Badge tone="warning">4xx</Badge>}
                    value={formatNumber(requests.clientError)}
                    ratio={requests.total ? requests.clientError / requests.total : 0}
                    tone="warning"
                  />
                  <StatRow
                    label={<Badge tone="danger">5xx</Badge>}
                    value={formatNumber(requests.serverError)}
                    ratio={requests.total ? requests.serverError / requests.total : 0}
                    tone="danger"
                  />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHead title="Latency" icon={<Icon name="clock" size={16} />} subtitle={`${formatNumber(lat.total)} samples`} />
              <CardBody>
                <div className={styles.statList}>
                  <StatRow
                    label="p50"
                    value={lat.p50Ms != null ? `${Math.round(lat.p50Ms)}ms` : '-'}
                    ratio={lat.p50Ms != null ? lat.p50Ms / latMax : 0}
                    tone="success"
                  />
                  <StatRow
                    label="p95"
                    value={lat.p95Ms != null ? `${Math.round(lat.p95Ms)}ms` : '-'}
                    ratio={lat.p95Ms != null ? lat.p95Ms / latMax : 0}
                    tone={p95Tone}
                  />
                  <StatRow
                    label="p99"
                    value={lat.p99Ms != null ? `${Math.round(lat.p99Ms)}ms` : '-'}
                    ratio={lat.p99Ms != null ? lat.p99Ms / latMax : 0}
                    tone={lat.p99Ms != null ? latencyTone(lat.p99Ms) : 'neutral'}
                  />
                  <StatRow
                    label="avg"
                    value={lat.avgMs != null ? `${Math.round(lat.avgMs)}ms` : '-'}
                    ratio={lat.avgMs != null ? lat.avgMs / latMax : 0}
                    tone={avgTone}
                  />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHead title="Runtime" icon={<Icon name="server" size={16} />} subtitle="Node.js process" />
              <CardBody>
                <div className={styles.heapRow}>
                  <span className={styles.statLabel}>Heap</span>
                  <span className={styles.statValue}>
                    {formatBytes(proc.heapUsedBytes)} / {formatBytes(proc.heapTotalBytes)}
                  </span>
                  <Bar ratio={heapRatio} tone={heapRatio > 0.9 ? 'danger' : heapRatio > 0.75 ? 'warning' : 'accent'} />
                </div>
                <dl className={styles.runtimeList}>
                  <div>
                    <dt>Resident memory</dt>
                    <dd className="mono">{formatBytes(proc.rssBytes)}</dd>
                  </div>
                  <div>
                    <dt>External memory</dt>
                    <dd className="mono">{formatBytes(proc.externalBytes)}</dd>
                  </div>
                  <div>
                    <dt>CPU time</dt>
                    <dd className="mono">{proc.cpuSeconds != null ? `${proc.cpuSeconds.toFixed(1)}s` : '-'}</dd>
                  </div>
                  <div>
                    <dt>Event loop lag</dt>
                    <dd>
                      {proc.eventLoopLagMs != null ? (
                        <Badge tone={lagTone(proc.eventLoopLagMs)} mono>
                          {proc.eventLoopLagMs.toFixed(1)}ms
                        </Badge>
                      ) : (
                        <span className="mono">-</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>GC collections</dt>
                    <dd className="mono">{proc.gcCount != null ? formatNumber(proc.gcCount) : '-'}</dd>
                  </div>
                  <div>
                    <dt>GC pause time</dt>
                    <dd className="mono">{proc.gcPauseMs != null ? `${Math.round(proc.gcPauseMs)}ms` : '-'}</dd>
                  </div>
                </dl>
              </CardBody>
            </Card>

            <Card>
              <CardHead title="Tasks by status" icon={<Icon name="list" size={16} />} subtitle={formatNumber(business.tasksTotal)} />
              <CardBody>
                {business.tasksTotal > 0 ? (
                  <div className={styles.statList}>
                    {(['todo', 'in_progress', 'done'] as TaskStatus[]).map((status) => {
                      const count = business.tasksByStatus[status] ?? 0;
                      return (
                        <StatRow
                          key={status}
                          label={<Badge tone={STATUS_META[status].tone}>{STATUS_META[status].label}</Badge>}
                          value={formatNumber(count)}
                          ratio={business.tasksTotal ? count / business.tasksTotal : 0}
                          tone={STATUS_META[status].tone}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className={styles.muted}>No task activity recorded yet.</p>
                )}
              </CardBody>
            </Card>
          </div>

          <Card className={styles.routes}>
            <CardHead title="Top routes" icon={<Icon name="terminal" size={16} />} subtitle="by request count" />
            <CardBody>
              {snapshot.routes.length ? (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <caption className="sr-only">Request counts by route</caption>
                    <thead>
                      <tr>
                        <th scope="col">Route</th>
                        <th scope="col">Requests</th>
                        <th scope="col">Errors</th>
                        <th scope="col">Avg</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.routes.slice(0, 10).map((route) => (
                        <tr key={`${route.method} ${route.route}`}>
                          <td>
                            <span className={styles.routeCell}>
                              <MethodTag method={route.method} />
                              <span className="mono">{route.route}</span>
                            </span>
                          </td>
                          <td className={styles.monoCell}>{formatNumber(route.count)}</td>
                          <td>
                            {route.errors > 0 ? (
                              <Badge tone="danger" mono>
                                {formatNumber(route.errors)}
                              </Badge>
                            ) : (
                              <span className={styles.muted}>0</span>
                            )}
                          </td>
                          <td className={styles.monoCell}>{route.avgMs != null ? `${Math.round(route.avgMs)}ms` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon="terminal"
                  title="No traffic recorded"
                  text="Routes appear here once the backend has served a request."
                  action={
                    <Button variant="secondary" onClick={refresh} loading={refreshing}>
                      <Icon name="refresh" size={15} />
                      Refresh
                    </Button>
                  }
                />
              )}
            </CardBody>
          </Card>

          {latency != null && (
            <p className={styles.footnote}>
              Scrape latency <span className="mono">{Math.round(latency)}ms</span> · source{' '}
              <span className="mono">{api.baseUrl.replace(/^https?:\/\//, '')}/metrics</span>
            </p>
          )}
        </>
      )}
    </>
  );
}
