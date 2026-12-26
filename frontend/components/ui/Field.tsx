'use client';

import { forwardRef } from 'react';
import styles from './ui.module.css';

interface CommonFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  labelAccessory?: React.ReactNode;
  wrapperClassName?: string;
}

function FieldShell({ id, label, hint, error, required, labelAccessory, wrapperClassName, children }: CommonFieldProps & { children: React.ReactNode }) {
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''} ${wrapperClassName ?? ''}`}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
        {labelAccessory ? <> {labelAccessory}</> : null}
      </label>
      {children}
      {hint && <span className={styles.hint} id={`${id}-hint`}>{hint}</span>}
      {error && (
        <span className={styles.errorText} id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length ? ids.join(' ') : undefined;
}

interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'>, CommonFieldProps {
  inputClassName?: string;
  rightSlot?: React.ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { id, label, hint, error, required, labelAccessory, wrapperClassName, inputClassName, rightSlot, className, ...inputProps },
  ref
) {
  const input = (
    <input
      ref={ref}
      id={id}
      className={`${styles.input} ${inputClassName ?? ''} ${className ?? ''}`}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, hint, error)}
      required={required}
      {...inputProps}
    />
  );
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} labelAccessory={labelAccessory} wrapperClassName={wrapperClassName}>
      {rightSlot ? (
        <div className={styles.inputWrap}>
          {input}
          {rightSlot}
        </div>
      ) : (
        input
      )}
    </FieldShell>
  );
});

interface TextAreaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>, CommonFieldProps {}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { id, label, hint, error, required, labelAccessory, wrapperClassName, className, ...textareaProps },
  ref
) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} labelAccessory={labelAccessory} wrapperClassName={wrapperClassName}>
      <textarea
        ref={ref}
        id={id}
        className={`${styles.textarea} ${className ?? ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        required={required}
        {...textareaProps}
      />
    </FieldShell>
  );
});

interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'>, CommonFieldProps {
  children: React.ReactNode;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { id, label, hint, error, required, labelAccessory, wrapperClassName, className, children, ...selectProps },
  ref
) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} labelAccessory={labelAccessory} wrapperClassName={wrapperClassName}>
      <select
        ref={ref}
        id={id}
        className={`${styles.select} ${className ?? ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        required={required}
        {...selectProps}
      >
        {children}
      </select>
    </FieldShell>
  );
});

export { styles as fieldStyles };
