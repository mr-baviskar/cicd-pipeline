'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/** Duration of the count-up tween. Kept short so it reads as feedback, not decoration. */
const DURATION_MS = 240;

interface AnimatedNumberProps {
  /** Latest value from the API. `null` renders an em-dash placeholder. */
  value: number | null;
  /** Formats the in-flight value (e.g. thousands separators or a unit suffix). */
  format?: (value: number) => string;
  className?: string;
}

/**
 * Tween between successive numeric readings so a KPI visibly "ticks" on each
 * refresh. The first reading is shown immediately (no ramp from zero), and the
 * animation is skipped entirely when the user prefers reduced motion.
 */
export function AnimatedNumber({ value, format = (v) => String(Math.round(v)), className }: AnimatedNumberProps) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value ?? 0);
  const fromRef = useRef(value ?? 0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (value == null) return;
    if (reduced) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    const from = fromRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) frameRef.current = requestAnimationFrame(tick);
      else fromRef.current = to;
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      fromRef.current = to;
    };
  }, [value, reduced]);

  if (value == null) return <span className={className}>-</span>;
  return <span className={className}>{format(display)}</span>;
}
