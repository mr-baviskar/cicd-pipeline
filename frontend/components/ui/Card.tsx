import styles from './ui.module.css';

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`${styles.card} ${className ?? ''}`} {...rest}>
      {children}
    </section>
  );
}

export function CardHead({
  title,
  icon,
  subtitle,
  actions,
  id
}: {
  title: string;
  icon?: React.ReactNode;
  subtitle?: string;
  actions?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className={styles.cardHead}>
      <h2 className={styles.cardTitle} id={id}>
        {icon}
        <span>{title}</span>
        {subtitle && <span className={styles.cardTitleSub}>{subtitle}</span>}
      </h2>
      {actions && <div className={styles.cardActions}>{actions}</div>}
    </div>
  );
}

export function CardBody({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`${styles.cardBody} ${className ?? ''}`} {...rest}>
      {children}
    </div>
  );
}

export { styles as cardStyles };
