'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Spinner, buttonClass } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Overlays';
import ThemeToggle from '@/components/smoothui/theme-toggle';
import { useApi } from '@/lib/providers/api';
import { useAuth } from '@/lib/providers/auth';
import { useTheme } from '@/lib/providers/theme';
import { GITHUB_URL, SERVICE_VERSION, docsUrl } from '@/lib/config';
import { useMediaQuery } from '@/lib/useMediaQuery';
import styles from './app-shell.module.css';

interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard/', label: 'Overview', short: 'Overview', icon: 'grid' },
  { href: '/dashboard/metrics/', label: 'Metrics', short: 'Metrics', icon: 'activity' },
  { href: '/dashboard/tasks/', label: 'Tasks', short: 'Tasks', icon: 'list' },
  { href: '/dashboard/console/', label: 'API Console', short: 'Console', icon: 'terminal' },
  { href: '/dashboard/endpoint/', label: 'Endpoint', short: 'Endpoint', icon: 'link' },
  { href: '/dashboard/settings/', label: 'Settings', short: 'Settings', icon: 'settings' }
];

function normalize(path: string): string {
  if (path.length > 1) return path.replace(/\/+$/, '');
  return path;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const api = useApi();
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, hydrated, logout } = useAuth();

  const [navOpen, setNavOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const current = normalize(pathname);

  // Only the workspace surfaces wear the dashboard chrome. The marketing
  // landing, the auth screens and every error/404 page render on their own.
  const isDashboard = current === '/dashboard' || current.startsWith('/dashboard/');

  // Close the off-canvas navigation whenever the route changes or on desktop.
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  // Escape closes the off-canvas navigation.
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  // Send anonymous visitors away from the dashboard once the session is known.
  useEffect(() => {
    if (isDashboard && hydrated && !isAuthenticated) {
      router.replace('/login/');
    }
  }, [isDashboard, hydrated, isAuthenticated, router]);

  const displayName = user?.name?.trim() || user?.email || 'Account';
  const initial = displayName.trim().charAt(0).toUpperCase();

  const authAction = isAuthenticated ? (
    <div className={styles.userChip}>
      <span className={styles.avatar} aria-hidden="true">
        {initial}
      </span>
      <span className={styles.userEmail} title={user?.email}>
        {displayName}
      </span>
      <button type="button" className={buttonClass({ variant: 'ghost', size: 'sm' })} onClick={() => setConfirmLogout(true)}>
        <Icon name="logOut" size={15} />
        <span className={styles.authLabel}>Log out</span>
      </button>
    </div>
  ) : (
    <Link href="/login/" className={buttonClass({ variant: 'primary', size: 'sm' })}>
      <Icon name="logIn" size={15} />
      <span className={styles.authLabel}>Log in</span>
    </Link>
  );

  // Marketing landing, auth screens and error pages own the full viewport.
  if (!isDashboard) {
    return <>{children}</>;
  }

  // The dashboard is private: hold the chrome back until the session is
  // confirmed, and bounce anonymous visitors to the sign-in screen.
  if (!hydrated || !isAuthenticated) {
    return (
      <div className={styles.authOnly}>
        <div className={styles.gate} role="status" aria-live="polite">
          <Spinner />
          <p className={styles.gateText}>
            {hydrated ? 'Redirecting to sign in…' : 'Checking your session…'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Off-canvas scrim (tablet + mobile) */}
      <div
        className={`${styles.scrim} ${navOpen && !isDesktop ? styles.scrimOpen : ''}`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />

      <aside className={`${styles.sidebar} ${navOpen ? styles.sidebarOpen : ''}`} aria-label="Primary">
        <Link href="/" className={styles.brand} aria-label="DevSecOps Platform home">
          <span className={styles.brandMark}>
            <Icon name="shield" size={20} />
          </span>
          <span className={styles.brandName}>
            <strong>devsecops-platform</strong>
            <small>Dashboard</small>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Sections">
          <span className={styles.navLabel}>Workspace</span>
          {NAV_ITEMS.map((item) => {
            const active = current === normalize(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFoot}>
          <a className={styles.sideLink} href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            <Icon name="github" size={16} />
            GitHub repository
            <Icon name="externalLink" size={13} className={styles.sideLinkEnd} />
          </a>
          <a className={styles.sideLink} href={docsUrl(api.baseUrl)} target="_blank" rel="noopener noreferrer">
            <Icon name="file" size={16} />
            API Docs
            <Icon name="externalLink" size={13} className={styles.sideLinkEnd} />
          </a>
          <p className={styles.sideVersion}>v{SERVICE_VERSION}</p>
        </div>
      </aside>

      <div className={styles.content}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={`${styles.iconAction} ${styles.menuBtn}`}
              onClick={() => setNavOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={navOpen}
            >
              <Icon name="menu" size={20} />
            </button>

            <Link href="/" className={styles.topbarBrand} aria-label="DevSecOps Platform home">
              <span className={styles.brandMarkSm}>
                <Icon name="shield" size={16} />
              </span>
              <strong>devsecops-platform</strong>
            </Link>

            <h1 className={styles.topbarTitle}>{NAV_ITEMS.find((n) => normalize(n.href) === current)?.label ?? 'Overview'}</h1>
          </div>

          <div className={styles.topbarRight}>
            <a
              className={styles.iconAction}
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub repository"
              title="GitHub repository"
            >
              <Icon name="github" size={18} />
            </a>
            <a
              className={styles.iconAction}
              href={docsUrl(api.baseUrl)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="API documentation"
              title="API documentation"
            >
              <Icon name="file" size={18} />
            </a>
            <ThemeToggle
              onThemeChange={(value) => {
                if (value !== 'system') setTheme(value);
              }}
              showSystem={false}
              size="sm"
              theme={theme}
              variant="sun-moon"
            />
            {authAction}
          </div>
        </header>

        <main id="main-content" className={styles.main} tabIndex={-1}>
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className={styles.bottomnav} aria-label="Primary mobile">
        {NAV_ITEMS.map((item) => {
          const active = current === normalize(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.bottomnavItem} ${active ? styles.bottomnavItemActive : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.short}</span>
            </Link>
          );
        })}
      </nav>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        text="You will be signed out of this device. You can sign back in at any time."
        confirmLabel="Log out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </div>
  );
}
