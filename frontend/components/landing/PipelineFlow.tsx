'use client';

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue
} from 'motion/react';
import { useRef } from 'react';
import { Icon } from '@/components/ui/Icon';
import { PIPELINE_STEPS, type PipelineStep } from '@/lib/landing';
import styles from './landing.module.css';

function PipelineNode({
  step,
  index,
  total,
  progress,
  reduce
}: {
  step: PipelineStep;
  index: number;
  total: number;
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  const at = total <= 1 ? 0 : index / (total - 1);
  const input = [Math.max(0, at - 0.14), at + 0.04];
  const opacity = useTransform(progress, input, [0.45, 1]);
  const dotScale = useTransform(progress, input, [0.85, 1]);

  return (
    <li className={styles.pipeStep}>
      <motion.span className={styles.pipeDot} style={reduce ? undefined : { scale: dotScale }}>
        <Icon name={step.icon} size={16} />
      </motion.span>
      <motion.div className={styles.pipeCard} style={reduce ? undefined : { opacity }}>
        <span className={styles.pipeIndex}>{String(index + 1).padStart(2, '0')}</span>
        <h3 className={styles.pipeTitle}>{step.title}</h3>
        <p className={styles.pipeDetail}>{step.detail}</p>
      </motion.div>
    </li>
  );
}

/**
 * The delivery pipeline rendered as a vertical timeline whose rail fills as the
 * section scrolls by; each node lights up in turn. Fully legible (and static)
 * under prefers-reduced-motion.
 */
export function PipelineFlow() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.55'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const total = PIPELINE_STEPS.length;

  return (
    <div className={styles.pipeline} ref={ref}>
      <span className={styles.pipeRail} aria-hidden="true">
        <motion.span className={styles.pipeRailFill} style={reduce ? undefined : { scaleY: progress }} />
      </span>
      <ol className={styles.pipeList}>
        {PIPELINE_STEPS.map((step, index) => (
          <PipelineNode
            key={step.key}
            step={step}
            index={index}
            total={total}
            progress={progress}
            reduce={reduce}
          />
        ))}
      </ol>
    </div>
  );
}
