'use client';

import { MARQUEE_ITEMS } from '@/lib/landing';
import styles from './landing.module.css';

/**
 * An endless horizontal strip of the tools this repository actually uses. The
 * list is duplicated so the CSS loop is seamless; the duplicate half is hidden
 * from assistive tech. Under prefers-reduced-motion the strip holds still.
 */
export function TechMarquee() {
  const loop = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  const half = MARQUEE_ITEMS.length;

  return (
    <div className={styles.marquee} aria-label="Tools used in this project">
      <div className={styles.marqueeTrack}>
        {loop.map((item, index) => (
          <span className={styles.marqueeItem} key={`${item}-${index}`} aria-hidden={index >= half}>
            <span className={styles.marqueeDot} aria-hidden="true" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
