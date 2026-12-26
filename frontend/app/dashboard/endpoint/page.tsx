'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, Spinner } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField, fieldStyles } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';
import { useApi } from '@/lib/providers/api';
import { useToast } from '@/lib/providers/toast';
import { copyText } from '@/lib/storage';
import { request } from '@/lib/http';
import { envLabelFor, docsUrl, validateBaseUrl, LOCAL_API_URL, PROD_API_URL } from '@/lib/config';
import type { HealthResponse, ReadyResponse } from '@/lib/types';
import styles from './endpoint.module.css';

type TestState =
  | { status: 'idle' }
  | { status: 'testing' }
  | { status: 'ok'; ms: number; health: HealthResponse; ready: ReadyResponse | null }
  | { status: 'error'; message: string };

export default function EndpointPage() {
  const api = useApi();
  const { toast } = useToast();

  const [value, setValue] = useState(api.baseUrl);
  const [touched, setTouched] = useState(false);
  const [test, setTest] = useState<TestState>({ status: 'idle' });

  // Keep the editor in sync whenever the applied target changes (save, reset or
  // the localStorage hydration that runs on the first paint).
  useEffect(() => {
    setValue(api.baseUrl);
  }, [api.baseUrl]);

  const validation = useMemo(() => validateBaseUrl(value), [value]);
  const dirty = value.trim() !== api.baseUrl;
  const env = envLabelFor(api.baseUrl);
  const showError = touched && !validation.ok;

  const runTest = useCallback(async (target: string) => {
    const parsed = validateBaseUrl(target);
    const url = parsed.ok ? parsed.normalized : target.trim();
    if (!url) {
      setTest({ status: 'error', message: 'Enter a backend URL first.' });
      return;
    }
    setTest({ status: 'testing' });
    const [health, ready] = await Promise.all([
      request<HealthResponse>(url, 'GET', '/health'),
      request<ReadyResponse>(url, 'GET', '/health/ready')
    ]);
    if (health.ok) {
      setTest({
        status: 'ok',
        ms: health.ms,
        health: health.data as HealthResponse,
        ready: ready.networkError ? null : ready.data
      });
    } else if (health.networkError) {
      setTest({
        status: 'error',
        message: `Could not reach ${url} - ${health.networkError}. Check the URL, CORS and that the service is running.`
      });
    } else {
      setTest({ status: 'error', message: `${url} responded ${health.status} ${health.statusText}.` });
    }
  }, []);

  // Automation: verify the live target on load and after every applied change.
  useEffect(() => {
    runTest(api.baseUrl);
  }, [api.baseUrl, runTest]);

  const handleSave = () => {
    setTouched(true);
    if (!validation.ok) return;
    api.setBaseUrl(validation.normalized);
    toast('Endpoint saved', 'success');
  };

  const handleReset = () => {
    api.resetBaseUrl();
    setTouched(false);
    toast('Reverted to the host default', 'info');
  };

  const handleCopy = async () => {
    const ok = await copyText(api.baseUrl);
    toast(ok ? 'URL copied' : 'Copy failed', ok ? 'success' : 'error');
  };

  return (
    <>
      <PageHeader
        title="Endpoint"
        subtitle="Point the dashboard at any backend and verify the connection before you use it."
        actions={
          <Button variant="secondary" onClick={() => runTest(value)} loading={test.status === 'testing'}>
            <Icon name="activity" size={16} />
            Test connection
          </Button>
        }
      />

      <Card className={styles.card}>
        <CardHead
          title="Backend target"
          icon={<Icon name="link" size={16} />}
          subtitle={api.isCustomBaseUrl ? 'Custom override · saved on this device' : 'Host default'}
          actions={
            <Badge tone={env === 'LOCAL' ? 'info' : 'accent'} mono>
              {env}
            </Badge>
          }
        />
        <CardBody>
          <div className={styles.editor}>
            <TextField
              id="endpoint-url"
              label="Base URL"
              type="url"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onBlur={() => setTouched(true)}
              error={showError ? validation.error : undefined}
              inputClassName={fieldStyles.inputMono}
              placeholder="https://api.example.com"
              spellCheck={false}
              autoComplete="off"
              hint="Every request from this browser goes here. Stored locally, never shared."
            />

            <div className={styles.presets} role="group" aria-label="Quick presets">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setValue(LOCAL_API_URL);
                  setTouched(true);
                }}
              >
                <Icon name="server" size={15} />
                Use local
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setValue(PROD_API_URL);
                  setTouched(true);
                }}
              >
                <Icon name="bolt" size={15} />
                Use production
              </Button>
            </div>

            <div className={styles.actions}>
              <Button variant="primary" onClick={handleSave} disabled={!validation.ok || !dirty}>
                <Icon name="checkCircle" size={16} />
                Save endpoint
              </Button>
              <Button
                variant="secondary"
                onClick={() => runTest(value)}
                loading={test.status === 'testing'}
                disabled={!validation.ok && dirty}
              >
                <Icon name="activity" size={16} />
                Test
              </Button>
              <Button variant="secondary" onClick={handleCopy}>
                <Icon name="copy" size={16} />
                Copy
              </Button>
              <Button variant="ghost" onClick={handleReset} disabled={!api.isCustomBaseUrl}>
                <Icon name="refresh" size={16} />
                Reset to default
              </Button>
            </div>

            {dirty && (
              <p className={styles.dirty} role="status">
                <Icon name="alertTriangle" size={14} />
                Unsaved change - click <strong>Save endpoint</strong> to apply it.
              </p>
            )}
          </div>
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead
          title="Connection test"
          icon={<Icon name="activity" size={16} />}
          subtitle="GET /health · GET /health/ready"
          actions={
            <Button size="sm" variant="ghost" onClick={() => runTest(value)} loading={test.status === 'testing'}>
              <Icon name="refresh" size={15} />
              Re-test
            </Button>
          }
        />
        <CardBody>
          {test.status === 'idle' && <p className={styles.hint}>Run a test to check reachability.</p>}

          {test.status === 'testing' && (
            <div className={styles.testRow} role="status" aria-live="polite">
              <Spinner />
              <span>Contacting the backend…</span>
            </div>
          )}

          {test.status === 'error' && <Alert kind="error">{test.message}</Alert>}

          {test.status === 'ok' && (
            <>
              <Alert kind="success">
                Online - responded in <strong>{test.ms}ms</strong>.
              </Alert>
              <dl className={styles.meta}>
                <div>
                  <dt>Version</dt>
                  <dd className="mono">v{test.health.version}</dd>
                </div>
                <div>
                  <dt>Environment</dt>
                  <dd className="mono">{test.health.environment}</dd>
                </div>
                <div>
                  <dt>Uptime</dt>
                  <dd className="mono">{Math.round(test.health.uptime)}s</dd>
                </div>
                <div>
                  <dt>Database</dt>
                  <dd>
                    {test.ready?.checks?.database === 'up' ? (
                      <Badge tone="success" icon="checkCircle">
                        Up
                      </Badge>
                    ) : (
                      <Badge tone="warning" icon="alertTriangle">
                        Unknown
                      </Badge>
                    )}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead title="Jump to" icon={<Icon name="terminal" size={16} />} subtitle="Opens against the saved target" />
        <CardBody>
          <div className={styles.chips}>
            <a
              className={styles.chip}
              href={`${api.baseUrl}/health`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Badge tone="accent" mono icon="terminal">
                GET
              </Badge>
              <span className="mono">/health</span>
              <Icon name="externalLink" size={13} />
            </a>
            <a
              className={styles.chip}
              href={docsUrl(api.baseUrl)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Badge tone="accent" mono icon="terminal">
                GET
              </Badge>
              <span className="mono">/docs</span>
              <Icon name="externalLink" size={13} />
            </a>
          </div>
          <p className={styles.hint}>
            This override is stored in your browser (<span className="mono">localStorage</span>) and only affects this
            device - handy for pointing the dashboard at a staging or preview backend. For a permanent change, update
            the deployment configuration (Ingress host or <span className="mono">lib/config.ts</span>).
          </p>
        </CardBody>
      </Card>
    </>
  );
}
