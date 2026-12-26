'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import ThemeToggle from '@/components/smoothui/theme-toggle';
import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/lib/providers/theme';
import styles from './error.module.css';

export interface ErrorPageProps {
  /** Large status figure — a number for HTTP-style pages, or a short word. */
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  /** Optional machine detail (error message, digest) shown in a mono well. */
  detail?: string;
  /** When provided, renders a "Try again" action. */
  onRetry?: () => void;
  /** Set false when rendering outside the theme provider (global-error). */
  withTheme?: boolean;
}

/** Theme switch isolated in its own component: it needs the ThemeProvider, so
 *  the global error boundary (which replaces the root layout) opts out. */
function HeaderThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <ThemeToggle
      onThemeChange={(value) => {
        if (value !== 'system') setTheme(value);
      }}
      showSystem={false}
      size="sm"
      theme={theme}
      variant="sun-moon"
    />
  );
}

/**
 * One theme-matched surface for every failure route: 404, runtime errors and
 * the global error boundary. Chrome-free so it can sit under any layout.
 */
export function ErrorPage({
  code,
  eyebrow,
  title,
  description,
  detail,
  onRetry,
  withTheme = true
}: ErrorPageProps) {
  const reduceMotion = useReducedMotion();

  const rise = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, ease: [0.23, 1, 0.32, 1] as const }
      };

  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />

      <header className={styles.topbar}>
        <Link className={styles.brand} href="/" aria-label="devsecops-platform home">
          <span className={styles.brandMark} aria-hidden="true">
            <Icon name="shield" size={17} />
          </span>
          devsecops-platform
        </Link>

        {withTheme && <HeaderThemeToggle />}
      </header>

      <main className={styles.body} id="main-content">
        <motion.div className={styles.card} {...rise}>
          <span className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            {eyebrow}
          </span>

          <p className={styles.code} aria-hidden="true">
            {code}
          </p>

          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>

          {detail && (
            <pre className={styles.detail} aria-label="Error detail">
              {detail}
            </pre>
          )}

          <div className={styles.actions}>
            <Link className={styles.primary} href="/">
              <Icon name="chevronLeft" size={16} />
              Back to home
            </Link>
            {onRetry ? (
              <button className={styles.secondary} type="button" onClick={onRetry}>
                <Icon name="refresh" size={16} />
                Try again
              </button>
            ) : (
              <Link className={styles.secondary} href="/dashboard/">
                <Icon name="grid" size={16} />
                Open dashboard
              </Link>
            )}
          </div>
        </motion.div>
      </main>

      <footer className={styles.footer}>
        <span>devsecops-platform</span>
        <Link className={styles.footerLink} href="/">
          Home
        </Link>
      </footer>
    </div>
  );
}
