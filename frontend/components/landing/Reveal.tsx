'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './landing.module.css';

interface RevealProps {
  children: React.ReactNode;
  /** Stagger offset in milliseconds. */
  delay?: number;
  className?: string;
}

/**
 * Fades and lifts its children into view the first time they enter the
 * viewport. Degrades gracefully: when IntersectionObserver is unavailable (or
 * during static export) the content is shown immediately instead of staying
 * hidden. Motion is disabled under prefers-reduced-motion via CSS.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${shown ? styles.revealIn : ''} ${className ?? ''}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
