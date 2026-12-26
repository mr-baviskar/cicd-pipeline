'use client';

import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { SkeletonLine } from '@/components/ui/Feedback';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { HttpTag, MethodTag } from '@/components/ui/StatusTag';
import { EmptyState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/layout/PageHeader';
import { useApi } from '@/lib/providers/api';
import { useHealth } from '@/hooks/useHealth';
import { SERVICE_VERSION, envLabelFor } from '@/lib/config';
import { fmtTime, fmtUptime, formatNumber } from '@/lib/format';
import { latencyLabel, latencyTone } from '@/lib/status';
import type { Tone } from '@/lib/types';
import styles from './overview.module.css';

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const stepX = 100 / (values.length - 1);
  const points = values.map((v, i) => `${(i * stepX).toFixed(1)},${(24 - ((v - min) / range) * 20 - 2).toFixed(1)}`).join(' ');
  const color = max > 800 ? 'var(--danger)' : max > 300 ? 'var(--warning)' : 'var(--success)';
  const last = points.split(' ').pop()!.split(',');
  return (
    <svg className={styles.sparkline} viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} />
      <circle cx={last[0]} cy={last[1]} r={2} fill={color} />
    </svg>
  );
}

function MetricCard({
  label,
  icon,
  tone,
  value,
  note,
  loading,
  children
}: {
  label: string;
  icon: string;
  tone: Tone;
  value: React.ReactNode;
  note: React.ReactNode;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <article className={styles.metric} aria-label={label}>
      <div className={styles.metricLabel}>
        <span className={`${styles.metricIcon} ${styles[`tone_${tone}`]}`}>
          <Icon name={icon} size={15} />
        </span>
        {label}
      </div>
      <div className={styles.metricValue}>
        {loading ? <SkeletonLine width="70%" /> : value}
      </div>
      <div className={styles.metricNote}>{loading ? <SkeletonLine width="50%" /> : note}</div>
      {children}
    </article>
  );
}

function StatusValue({ tone, icon, children }: { tone: Tone; icon: string; children: React.ReactNode }) {
  return (
    <span className={styles.statusValue}>
      <span className={`${styles.statusIcon} ${styles[`tone_${tone}`]}`}>
        <Icon name={icon} size={16} />
      </span>
      {children}
    </span>
  );
}

export default function OverviewPage() {
  const api = useApi();
  const {
    health,
    online,
    ready,
    readyOnline,
    latency,
    latencyHistory,
    requestsServed,
    lastUpdated,
    loading,
    refreshing,
    refresh
  } = useHealth();

  const backendTone: Tone = online === null ? 'neutral' : online ? 'success' : 'danger';
  const latencyToneValue = latency != null ? latencyTone(latency) : 'neutral';
  const env = envLabelFor(api.baseUrl);
  const dbUp = ready?.checks?.database === 'up';
  const readyState: 'pending' | 'ok' | 'down' =
    readyOnline === null ? 'pending' : readyOnline && dbUp ? 'ok' : 'down';
  const recent = api.history.slice(0, 8);

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Live health, metrics and recent API activity."
        actions={
          <>
            <span className={styles.lastUpdated} aria-live="polite">
              <span
                className={`${styles.pulse} ${online === null ? styles.pulsePending : online ? styles.pulseOk : styles.pulseErr}`}
                aria-hidden="true"
              />
              {lastUpdated ? `Last updated ${fmtTime(lastUpdated)}` : 'Waiting for first check…'}
            </span>
            <Button variant="primary" onClick={refresh} loading={refreshing}>
              <Icon name="refresh" size={16} />
              Refresh all
            </Button>
          </>
        }
      />

      <section className={styles.statusGrid} aria-label="System status">
        <MetricCard
          label="Frontend"
          icon="monitor"
          tone="success"
          value={
            <StatusValue tone="success" icon="checkCircle">
              Online
            </StatusValue>
          }
          note={`v${SERVICE_VERSION}`}
        />

        <MetricCard
          label="Backend"
          icon="server"
          tone={backendTone}
          loading={loading}
          value={
            online === null ? (
              <StatusValue tone="neutral" icon="clock">
                Checking
              </StatusValue>
            ) : online ? (
              <StatusValue tone="success" icon="checkCircle">
                Online
              </StatusValue>
            ) : (
              <StatusValue tone="danger" icon="xCircle">
                Offline
              </StatusValue>
            )
          }
          note={online ? `v${health?.version ?? SERVICE_VERSION}` : online === null ? 'Contacting API…' : 'Unreachable'}
        />

        <MetricCard
          label="Readiness"
          icon="shield"
          tone={readyState === 'ok' ? 'success' : readyState === 'down' ? 'danger' : 'neutral'}
          loading={loading}
          value={
            readyState === 'pending' ? (
              <StatusValue tone="neutral" icon="clock">
                Checking
              </StatusValue>
            ) : readyState === 'ok' ? (
              <StatusValue tone="success" icon="checkCircle">
                Ready
              </StatusValue>
            ) : (
              <StatusValue tone="danger" icon="xCircle">
                Not ready
              </StatusValue>
            )
          }
          note={
            readyState === 'pending'
              ? 'Database probe pending'
              : `Database ${dbUp ? 'reachable' : 'unreachable'}`
          }
        />

        <MetricCard
          label="Latency (health)"
          icon="clock"
          tone={latencyToneValue}
          loading={loading}
          value={
            <span className={styles.monoValue}>
              <AnimatedNumber value={latency} format={(v) => `${Math.round(v)}ms`} />
            </span>
          }
          note={
            latency != null ? (
              <Badge tone={latencyToneValue} icon={latencyToneValue === 'success' ? 'bolt' : latencyToneValue === 'warning' ? 'clock' : 'alertTriangle'}>
                {latencyLabel(latency)}
              </Badge>
            ) : (
              '-'
            )
          }
        >
          <Sparkline values={latencyHistory} />
        </MetricCard>

        <MetricCard
          label="Requests served"
          icon="activity"
          tone="neutral"
          loading={loading}
          value={
            <span className={styles.monoValue}>
              <AnimatedNumber value={requestsServed} format={formatNumber} />
            </span>
          }
          note={health ? `Uptime ${fmtUptime(health.uptime)}` : '-'}
        />

        <MetricCard
          label="Backend target"
          icon="link"
          tone={env === 'LOCAL' ? 'info' : 'accent'}
          value={
            <Badge tone={env === 'LOCAL' ? 'info' : 'accent'} mono>
              {env}
            </Badge>
          }
          note={
            <span className={styles.targetUrl} title={api.baseUrl}>
              {api.baseUrl}
            </span>
          }
        />
      </section>

      <Card className={styles.recent}>
        <CardHead
          title="Recent requests"
          icon={<Icon name="clock" size={16} />}
          subtitle={`${api.history.length} recorded`}
          actions={
            <Button size="sm" variant="ghost" onClick={api.clearHistory} disabled={!api.history.length}>
              <Icon name="trash" size={15} />
              Clear
            </Button>
          }
        />
        <CardBody>
          {recent.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className="sr-only">Recent API requests</caption>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Request</th>
                    <th scope="col">Status</th>
                    <th scope="col">Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((entry) => (
                    <tr key={entry.id}>
                      <td className={styles.monoCell}>{fmtTime(entry.time)}</td>
                      <td>
                        <span className={styles.endpoint}>
                          <MethodTag method={entry.method} />
                          <span className="mono">{entry.endpoint.replace(`${entry.method} `, '')}</span>
                        </span>
                      </td>
                      <td>
                        <HttpTag status={entry.status} />
                      </td>
                      <td className={styles.monoCell}>{entry.ms}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="clock"
              title="No requests yet"
              text="Health checks run automatically every 15 seconds - they will appear here."
              action={
                <Button variant="secondary" onClick={refresh} loading={refreshing}>
                  <Icon name="refresh" size={15} />
                  Run a check
                </Button>
              }
            />
          )}
        </CardBody>
      </Card>
    </>
  );
}
