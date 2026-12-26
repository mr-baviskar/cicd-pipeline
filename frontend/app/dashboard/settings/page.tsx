'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import ThemeToggle from '@/components/smoothui/theme-toggle';
import { useApi } from '@/lib/providers/api';
import { useAuth } from '@/lib/providers/auth';
import { useTheme } from '@/lib/providers/theme';
import { useToast } from '@/lib/providers/toast';
import { copyText } from '@/lib/storage';
import { envLabelFor, docsUrl, GITHUB_URL, AUTHOR_NAME, AUTHOR_URL, SERVICE_VERSION } from '@/lib/config';
import styles from './settings.module.css';

export default function SettingsPage() {
  const api = useApi();
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const env = envLabelFor(api.baseUrl);
  const displayName = user?.name?.trim() || user?.email || 'Account';
  const initial = displayName.trim().charAt(0).toUpperCase();

  const handleCopy = async () => {
    const ok = await copyText(api.baseUrl);
    toast(ok ? 'URL copied' : 'Copy failed', ok ? 'success' : 'error');
  };

  const handleCopyId = async () => {
    if (!user?.id) return;
    const ok = await copyText(user.id);
    toast(ok ? 'User ID copied' : 'Copy failed', ok ? 'success' : 'error');
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your account, backend target, appearance and helpful links." />

      <Card className={styles.card}>
        <CardHead title="Account" icon={<Icon name="user" size={16} />} subtitle="Signed in" />
        <CardBody>
          {user ? (
            <>
              <div className={styles.account}>
                <span className={styles.accountAvatar} aria-hidden="true">
                  {initial}
                </span>
                <div className={styles.accountInfo}>
                  <p className={styles.accountName}>{displayName}</p>
                  <p className={styles.accountEmail}>
                    <Icon name="mail" size={14} />
                    {user.email}
                  </p>
                </div>
                {user.role && <Badge tone="accent">{user.role}</Badge>}
              </div>
              {user.id && (
                <div className={styles.urlRow}>
                  <div className={styles.urlField}>
                    <p className={styles.rowLabel} id="user-id-label">
                      User ID
                    </p>
                    <code className={`${styles.urlValue} mono`} aria-labelledby="user-id-label">
                      {user.id}
                    </code>
                  </div>
                  <Button variant="secondary" onClick={handleCopyId} className={styles.copyBtn}>
                    <Icon name="copy" size={16} />
                    Copy ID
                  </Button>
                </div>
              )}
            </>
          ) : (
            <p className={styles.hint}>No account loaded.</p>
          )}
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead
          title="Backend target"
          icon={<Icon name="server" size={16} />}
          subtitle={api.isCustomBaseUrl ? 'Custom override' : 'Host default'}
          actions={
            <Badge tone={env === 'LOCAL' ? 'info' : 'accent'} mono>
              {env}
            </Badge>
          }
        />
        <CardBody>
          <div className={styles.urlRow}>
            <div className={styles.urlField}>
              <p className={styles.rowLabel} id="base-url-label">
                Base URL
              </p>
              <code className={`${styles.urlValue} mono`} aria-labelledby="base-url-label">
                {api.baseUrl}
              </code>
            </div>
            <Link href="/dashboard/endpoint/" className={buttonClass({ variant: 'primary' })}>
              <Icon name="link" size={16} />
              Change endpoint
            </Link>
            <Button variant="secondary" onClick={handleCopy} className={styles.copyBtn}>
              <Icon name="copy" size={16} />
              Copy URL
            </Button>
          </div>

          <div className={styles.chips} role="group" aria-label="API documentation shortcuts">
            <a className={styles.chip} href={docsUrl(api.baseUrl)} target="_blank" rel="noopener noreferrer">
              <Badge tone="accent" mono icon="terminal">
                GET
              </Badge>
              <span className="mono">/docs</span>
              <Icon name="externalLink" size={13} />
            </a>
            <a className={styles.chip} href={`${api.baseUrl.replace(/\/+$/, '')}/health`} target="_blank" rel="noopener noreferrer">
              <Badge tone="accent" mono icon="terminal">
                GET
              </Badge>
              <span className="mono">/health</span>
              <Icon name="externalLink" size={13} />
            </a>
          </div>
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead title="Appearance" icon={<Icon name="sun" size={16} />} />
        <CardBody>
          <p className={styles.rowLabel} id="theme-label">
            Theme
          </p>
          <ThemeToggle
            aria-label="Theme"
            onThemeChange={(value) => {
              if (value !== 'system') setTheme(value);
            }}
            showSystem={false}
            size="md"
            theme={theme}
            variant="pill"
          />
          <p className={styles.hint}>Your choice is saved on this device and applied instantly.</p>
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead title="Links" icon={<Icon name="externalLink" size={16} />} />
        <CardBody>
          <ul className={styles.linkList}>
            <li>
              <a className={styles.linkRow} href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                <span className={styles.linkIcon}>
                  <Icon name="github" size={18} />
                </span>
                <span className={styles.linkText}>
                  <strong>GitHub repository</strong>
                  <small>Source code, CI/CD pipeline and Docker setup.</small>
                </span>
                <Icon name="externalLink" size={15} />
              </a>
            </li>
            <li>
              <a className={styles.linkRow} href={docsUrl(api.baseUrl)} target="_blank" rel="noopener noreferrer">
                <span className={styles.linkIcon}>
                  <Icon name="file" size={18} />
                </span>
                <span className={styles.linkText}>
                  <strong>API documentation</strong>
                  <small>Interactive Swagger UI for every endpoint.</small>
                </span>
                <Icon name="externalLink" size={15} />
              </a>
            </li>
            <li>
              <a className={styles.linkRow} href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
                <span className={styles.linkIcon}>
                  <Icon name="user" size={18} />
                </span>
                <span className={styles.linkText}>
                  <strong>{AUTHOR_NAME}</strong>
                  <small>Project author.</small>
                </span>
                <Icon name="externalLink" size={15} />
              </a>
            </li>
          </ul>
        </CardBody>
      </Card>

      <Card className={styles.card}>
        <CardHead title="About" icon={<Icon name="info" size={16} />} />
        <CardBody>
          <dl className={styles.meta}>
            <div>
              <dt>Service version</dt>
              <dd className="mono">v{SERVICE_VERSION}</dd>
            </div>
            <div>
              <dt>Environment</dt>
              <dd>
                <Badge tone={env === 'LOCAL' ? 'info' : 'accent'} mono>
                  {env}
                </Badge>
              </dd>
            </div>
            <div>
              <dt>Framework</dt>
              <dd>Next.js (App Router)</dd>
            </div>
          </dl>
        </CardBody>
      </Card>
    </>
  );
}
