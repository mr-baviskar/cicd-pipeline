'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { readCookieConsent, writeCookieConsent, type CookieConsent as ConsentChoice } from '@/lib/storage';
import styles from './cookie-consent.module.css';

/**
 * Persistent, dismissible cookie notice. Rendered once from the root layout so
 * it can appear on every surface (marketing, auth and dashboard). It stays out
 * of the way until the visitor makes a choice, which is stored per-device.
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // The dashboard wears a fixed bottom nav on small screens; lift the notice
  // above it there so the two never collide.
  const lifted = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

  // Read the stored choice after mount so the server and first client render
  // agree (avoids a hydration mismatch on the static export).
  useEffect(() => {
    if (!readCookieConsent()) setOpen(true);
  }, []);

  if (!open) return null;

  const decide = (value: ConsentChoice) => {
    writeCookieConsent(value);
    setOpen(false);
  };

  return (
    <aside
      className={`${styles.banner} ${lifted ? styles.lifted : ''}`.trim()}
      role="region"
      aria-label="Cookie consent"
      data-testid="cookie-consent"
    >
      <span className={styles.mark} aria-hidden="true">
        <Icon name="shield" size={18} />
      </span>
      <div className={styles.body}>
        <p className={styles.title}>We use cookies</p>
        <p className={styles.text}>
          Essential cookies keep you signed in and secure the app. Optional cookies help us understand usage - you stay in control.
        </p>
      </div>
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onClick={() => decide('essential')}>
          Essential only
        </Button>
        <Button variant="primary" size="sm" onClick={() => decide('all')}>
          Accept all
        </Button>
      </div>
    </aside>
  );
}
