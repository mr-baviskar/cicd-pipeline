import { Icon } from './Icon';
import styles from './ui.module.css';

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`${styles.skeleton} ${className ?? ''}`} style={style} aria-hidden="true" />;
}

export function SkeletonLine({ width = '100%' }: { width?: string }) {
  return <Skeleton className={styles.skeletonLine} style={{ width }} />;
}

export function SkeletonBlock({ height = 92 }: { height?: number }) {
  return <Skeleton className={styles.skeletonBlock} style={{ height }} />;
}

const ALERT_ICON: Record<string, string> = {
  success: 'checkCircle',
  error: 'xCircle',
  warning: 'alertTriangle',
  info: 'info'
};

const ALERT_CLASS: Record<string, string> = {
  success: styles.alertSuccess,
  error: styles.alertError,
  warning: styles.alertWarning,
  info: styles.alertInfo
};

export function Alert({
  kind = 'info',
  children,
  className
}: {
  kind?: 'success' | 'error' | 'warning' | 'info';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`${styles.alert} ${ALERT_CLASS[kind]} ${className ?? ''}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span className={styles.alertIcon}>
        <Icon name={ALERT_ICON[kind]} size={17} />
      </span>
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({
  icon = 'inbox',
  title,
  text,
  action
}: {
  icon?: string;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyIcon}>
        <Icon name={icon} size={44} strokeWidth={1.5} />
      </div>
      <h3 className={styles.emptyTitle}>{title}</h3>
      {text && <p className={styles.emptyText}>{text}</p>}
      {action}
    </div>
  );
}
