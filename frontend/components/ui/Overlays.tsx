'use client';

import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';
import styles from './ui.module.css';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared behaviour for overlay surfaces: focus the first control on open, trap
 * Tab, close on Escape, lock background scroll and restore focus on close.
 */
function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;

    const getFocusable = () =>
      node ? Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null) : [];

    const first = getFocusable()[0];
    first?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (!focusable.length) return;
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  return ref;
}

interface SurfaceProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Drawer({ open, title, onClose, children, footer }: SurfaceProps) {
  const ref = useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div
      className={`${styles.backdrop} ${styles.drawerBackdrop}`}
      onClick={onClose}
      role="presentation"
      data-testid="drawer-backdrop"
    >
      <div
        ref={ref}
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.drawerHead}>
          <h2 className={styles.drawerTitle}>{title}</h2>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className={styles.drawerBody}>{children}</div>
        {footer && <div className={styles.drawerFoot}>{footer}</div>}
      </div>
    </div>
  );
}

export function Sheet({ open, title, onClose, children, footer }: SurfaceProps) {
  const ref = useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div
      className={`${styles.backdrop} ${styles.sheetBackdrop}`}
      onClick={onClose}
      role="presentation"
      data-testid="sheet-backdrop"
    >
      <div
        ref={ref}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.sheetGrabber} aria-hidden="true" />
        <h2 className={styles.drawerTitle} style={{ marginBottom: 'var(--space-4)' }}>
          {title}
        </h2>
        {children}
        {footer && <div style={{ marginTop: 'var(--space-4)' }}>{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Delete',
  busy,
  onConfirm,
  onCancel
}: {
  open: boolean;
  title: string;
  text: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useOverlay(open, onCancel);
  if (!open) return null;
  return (
    <div
      className={`${styles.backdrop} ${styles.modalBackdrop}`}
      onClick={onCancel}
      role="presentation"
      data-testid="confirm-backdrop"
    >
      <div
        ref={ref}
        className={styles.modal}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.modalTitle}>{title}</h2>
        <p className={styles.modalText}>{text}</p>
        <div className={styles.modalActions}>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
