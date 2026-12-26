'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import ThemeToggle from '@/components/smoothui/theme-toggle';
import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/lib/providers/theme';
import { GITHUB_URL } from '@/lib/config';
import styles from './auth.module.css';

export function AuthLayout({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className={styles.page}>
        <header className={styles.topbar}>
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark} aria-hidden="true">
              <Icon name="shield" size={17} />
            </span>
            devsecops-platform
          </Link>

          <div className={styles.topbarActions}>
            <ThemeToggle
              onThemeChange={(value) => {
                if (value !== 'system') setTheme(value);
              }}
              showSystem={false}
              size="sm"
              theme={theme}
              variant="sun-moon"
            />
            <Link className={styles.backLink} href="/">
              <Icon name="chevronLeft" size={15} />
              Back to home
            </Link>
          </div>
        </header>

        <main className={styles.body} id="main-content">
          {children}
        </main>

        <footer className={styles.footer}>
          <span>© {new Date().getFullYear()} devsecops-platform</span>
          <a className={styles.footerLink} href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </footer>
      </div>
    </>
  );
}
