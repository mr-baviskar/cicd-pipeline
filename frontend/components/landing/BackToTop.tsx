'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Icon } from '@/components/ui/Icon';
import styles from './landing.module.css';

/**
 * Floating action that returns the visitor to the top once they have scrolled
 * past the fold. Always mounted (so it can transition in) but inert and hidden
 * until needed.
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      className={`${styles.toTop} ${visible ? styles.toTopVisible : ''}`.trim()}
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={visible ? 0 : -1}
    >
      <Icon name="arrowUp" size={18} />
    </button>
  );
}
