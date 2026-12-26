import { Icon } from './Icon';
import type { Tone } from '@/lib/types';
import styles from './ui.module.css';

const TONE_CLASS: Record<Tone, string> = {
  neutral: styles.badgeNeutral,
  accent: styles.badgeAccent,
  success: styles.badgeSuccess,
  warning: styles.badgeWarning,
  danger: styles.badgeDanger,
  info: styles.badgeInfo
};

interface BadgeProps {
  tone?: Tone;
  mono?: boolean;
  icon?: string;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', mono, icon, children, className }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${TONE_CLASS[tone]} ${mono ? styles.badgeMono : ''} ${className ?? ''}`}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}
