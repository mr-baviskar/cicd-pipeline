'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { HERO_STATS, type HeroStat } from '@/lib/landing';
import styles from './landing.module.css';

/** Animate a number from zero to `target` once `run` flips true. */
function useCountUp(target: number, run: boolean, reduce: boolean): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!run) return;
    if (reduce || target === 0) {
      setValue(target);
      return;
    }
    const duration = 1100;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * target));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, reduce, target]);

  return value;
}

function StatCard({ stat, run, reduce }: { stat: HeroStat; run: boolean; reduce: boolean }) {
  const value = useCountUp(stat.value, run, reduce);
  return (
    <div className={styles.statCard}>
      <span className={styles.statValue}>
        {value}
        {stat.suffix ?? ''}
      </span>
      <span className={styles.statLabel}>{stat.label}</span>
    </div>
  );
}

/**
 * A band of headline numbers that count up the first time the section is
 * scrolled into view. Values derive from the landing data module, so they never
 * drift out of sync with the rest of the page.
 */
export function StatBand() {
  const reduce = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setRun(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRun(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.statBand} ref={ref}>
      {HERO_STATS.map((stat) => (
        <StatCard key={stat.label} run={run} reduce={reduce} stat={stat} />
      ))}
    </div>
  );
}
