'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Feedback';
import { HttpTag, MethodTag } from '@/components/ui/StatusTag';
import { ResponseViewer } from '@/components/console/JsonViewer';
import ContentSkeleton from '@/components/smoothui/content-skeleton';
import { useApi } from '@/lib/providers/api';
import { useToast } from '@/lib/providers/toast';
import { docsUrl } from '@/lib/config';
import { copyText } from '@/lib/storage';
import { fmtTime } from '@/lib/format';
import styles from './console.module.css';

const ENDPOINTS = ['/health', '/health/live', '/health/ready', '/metrics'];

export default function ConsolePage() {
  const api = useApi();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const response = api.response;
  const label = response?.label ?? '';
  const [, path = ''] = label.split(' ');

  const callEndpoint = async (endpoint: string) => {
    setBusy(endpoint);
    await api.request('GET', endpoint);
    setBusy(null);
  };

  const handleCopy = async () => {
    if (!response) return;
    const ok = await copyText(response.raw);
    toast(ok ? 'Response copied' : 'Copy failed', ok ? 'success' : 'error');
  };

  return (
    <>
      <PageHeader
        title="API Console"
        subtitle="Call public endpoints and inspect raw responses. Authenticated calls reuse your session token."
        actions={
          <a className={styles.docsLink} href={docsUrl(api.baseUrl)} target="_blank" rel="noopener noreferrer">
            <Icon name="file" size={16} />
            Swagger API Docs
            <Icon name="externalLink" size={14} />
          </a>
        }
      />

      <Card className={styles.endpointsCard}>
        <CardHead
          title="Endpoints"
          icon={<Icon name="terminal" size={16} />}
          subtitle={api.baseUrl.replace(/^https?:\/\//, '')}
        />
        <CardBody>
          <div className={styles.chips} role="group" aria-label="API endpoint shortcuts">
            {ENDPOINTS.map((endpoint) => (
              <button
                key={endpoint}
                type="button"
                className={styles.chip}
                onClick={() => callEndpoint(endpoint)}
                disabled={busy !== null}
                aria-busy={busy === endpoint || undefined}
              >
                <MethodTag method="GET" />
                <span className="mono">{endpoint}</span>
                {busy === endpoint && <span className={styles.chipSpinner} aria-hidden="true" />}
              </button>
            ))}
            <a className={styles.chip} href={docsUrl(api.baseUrl)} target="_blank" rel="noopener noreferrer">
              <MethodTag method="GET" />
              <span className="mono">/docs</span>
            </a>
          </div>
        </CardBody>
      </Card>

      <div className={styles.grid}>
        <Card>
          <CardHead
            title="Response"
            icon={<Icon name="bolt" size={16} />}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={handleCopy} disabled={!response}>
                  <Icon name="copy" size={15} />
                  Copy
                </Button>
                <Button size="sm" variant="ghost" onClick={api.clearResponse} disabled={!response}>
                  <Icon name="x" size={15} />
                  Clear
                </Button>
              </>
            }
          />
          <CardBody>
            <div className={styles.respHead}>
              {response ? (
                <>
                  <span className={styles.respLabel}>
                    <MethodTag method="GET" />
                    <span className="mono">{path}</span>
                  </span>
                  <span className={styles.respMeta}>
                    <HttpTag status={response.status} />
                    <span className={styles.respMs}>{response.ms}ms</span>
                  </span>
                </>
              ) : (
                <span className={styles.respIdle}>Idle</span>
              )}
            </div>
            <ContentSkeleton loading={busy !== null}>
              <ResponseViewer record={response} />
            </ContentSkeleton>
          </CardBody>
        </Card>

        <Card>
          <CardHead
            title="Request history"
            icon={<Icon name="clock" size={16} />}
            subtitle={api.history.length ? `${api.history.length} entries` : undefined}
            actions={
              <Button size="sm" variant="ghost" onClick={api.clearHistory} disabled={!api.history.length}>
                <Icon name="trash" size={15} />
                Clear
              </Button>
            }
          />
          <CardBody>
            {api.history.length ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <caption className="sr-only">Recent API requests</caption>
                  <thead>
                    <tr>
                      <th scope="col">Time</th>
                      <th scope="col">Endpoint</th>
                      <th scope="col">Status</th>
                      <th scope="col">Latency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {api.history.map((entry) => (
                      <tr key={entry.id}>
                        <td className={styles.monoCell}>{fmtTime(entry.time)}</td>
                        <td className={styles.endpointCell}>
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
              <EmptyState icon="clock" title="No requests yet" text="Run an endpoint above to start recording history." />
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
