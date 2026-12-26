'use client';

import { forwardRef } from 'react';
import styles from './ui.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: styles.btnPrimary,
  secondary: styles.btnSecondary,
  ghost: styles.btnGhost,
  danger: styles.btnDanger
};

export interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  icon?: boolean;
  className?: string;
}

/** Shared class builder so anchors/Next Links can match the button look. */
export function buttonClass({ variant = 'secondary', size = 'md', block, loading, icon, className }: ButtonClassOptions = {}): string {
  return [
    styles.btn,
    VARIANT_CLASS[variant],
    size === 'sm' ? styles.btnSm : '',
    block ? styles.btnBlock : '',
    loading ? styles.btnLoading : '',
    icon ? styles.btnIcon : '',
    className ?? ''
  ]
    .filter(Boolean)
    .join(' ');
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonClassOptions {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', block, loading, icon, className, children, disabled, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      className={buttonClass({ variant, size, block, loading, icon, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
});

export function Spinner({ className }: { className?: string }) {
  return <span className={`${styles.spinner} ${className ?? ''}`} role="status" aria-label="Loading" />;
}
