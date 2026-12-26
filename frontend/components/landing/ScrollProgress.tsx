'use client';

import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import styles from './landing.module.css';

/**
 * A thin accent bar pinned under the header that tracks reading progress as
 * the page scrolls. Reports progress to assistive tech as a hidden value.
 */
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  return (
    <motion.div
      className={styles.progressBar}
      style={{ scaleX: reduce ? scrollYProgress : smooth }}
      role="progressbar"
      aria-label="Page scroll progress"
      aria-hidden="true"
    />
  );
}
