'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import SmoothButton from '@/components/smoothui/smooth-button';
import { Icon } from '@/components/ui/Icon';
import { Alert } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Field';
import { useAuth } from '@/lib/providers/auth';
import { useToast } from '@/lib/providers/toast';
import { extractErrorMessage } from '@/lib/http';
import styles from './auth.module.css';

export type AuthMode = 'login' | 'register';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  name?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { toast } = useToast();
  const { login, register, logout, isAuthenticated, hydrated, user } = useAuth();

  const isRegister = mode === 'register';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  const signedIn = hydrated && isAuthenticated;

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (isRegister && !name.trim()) next.name = 'Your name is required.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    else if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (isRegister) {
      if (!confirm) next.confirm = 'Confirm your password.';
      else if (confirm !== password) next.confirm = 'Passwords do not match.';
      if (!accepted) next.terms = 'Please accept the terms to continue.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setBusy(true);
    const trimmedEmail = email.trim();
    const res = isRegister
      ? await register({ email: trimmedEmail, name: name.trim(), password })
      : await login({ email: trimmedEmail, password });
    setBusy(false);

    if (res.ok) {
      setPassword('');
      setConfirm('');
      toast(isRegister ? 'Account created - welcome.' : 'Signed in.', 'success');
      router.push('/dashboard/');
      return;
    }
    setFormError(extractErrorMessage(res.data) || 'Something went wrong. Please try again.');
  };

  const pwToggle = (
    <button
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      className={styles.pwToggle}
      type="button"
      onClick={() => setShowPassword((v) => !v)}
    >
      <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
    </button>
  );

  if (signedIn) {
    const displayName = user?.name || user?.email || 'your account';
    return (
      <div className={styles.card}>
        <div className={styles.signedIn}>
          <span className={styles.signedIcon}>
            <Icon name="checkCircle" size={28} />
          </span>
          <h1 className={styles.title}>You&apos;re already signed in</h1>
          <p className={styles.subtitle}>
            Signed in as <strong>{displayName}</strong>.
          </p>
          <div className={styles.signedActions}>
            <SmoothButton
              className="h-11 w-full text-[0.9375rem]"
              color="accent"
              variant="solid"
              onClick={() => router.push('/dashboard/')}
            >
              <Icon name="grid" size={16} />
              Go to dashboard
            </SmoothButton>
            <SmoothButton
              className="h-11 w-full text-[0.9375rem]"
              color="neutral"
              onClick={logout}
              variant="outline"
            >
              <Icon name="logOut" size={16} />
              Log out
            </SmoothButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.card} ${isRegister ? styles.cardWide : ''}`}>
      <h1 className={styles.title}>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <p className={styles.subtitle}>
        {isRegister
          ? 'Set up an account to manage tasks and call authenticated endpoints.'
          : 'Sign in to manage tasks and call authenticated endpoints.'}
      </p>

      {formError && (
        <Alert kind="error" className={styles.alertGap}>
          {formError}
        </Alert>
      )}

      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        {isRegister && (
          <TextField
            autoComplete="name"
            error={errors.name}
            id="auth-name"
            label="Full name"
            placeholder="Jane Doe"
            required
            type="text"
            value={name}
            wrapperClassName={styles.fieldCompact}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <TextField
          autoComplete="username"
          error={errors.email}
          id="auth-email"
          label="Email"
          placeholder="you@example.com"
          required
          type="email"
          value={email}
          wrapperClassName={styles.fieldCompact}
          onChange={(e) => setEmail(e.target.value)}
        />

        {isRegister ? (
          <div className={styles.grid2}>
            <TextField
              autoComplete="new-password"
              error={errors.password}
              id="auth-password"
              label="Password"
              inputClassName={styles.inputWithToggle}
              labelAccessory={<span className={styles.labelHint}>min 8</span>}
              placeholder="Password"
              required
              rightSlot={pwToggle}
              type={showPassword ? 'text' : 'password'}
              value={password}
              wrapperClassName={styles.fieldCompact}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextField
              autoComplete="new-password"
              error={errors.confirm}
              id="auth-confirm"
              label="Confirm"
              placeholder="Repeat"
              required
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              wrapperClassName={styles.fieldCompact}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
        ) : (
          <TextField
            autoComplete="current-password"
            error={errors.password}
            id="auth-password"
            label="Password"
            inputClassName={styles.inputWithToggle}
            placeholder="Enter your password"
            required
            rightSlot={pwToggle}
            type={showPassword ? 'text' : 'password'}
            value={password}
            wrapperClassName={styles.fieldCompact}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}

        {isRegister ? (
          <div>
            <label className={styles.check}>
              <input
                checked={accepted}
                type="checkbox"
                onChange={(e) => {
                  setAccepted(e.target.checked);
                  if (e.target.checked) setErrors((prev) => ({ ...prev, terms: undefined }));
                }}
              />
              I agree to use this platform responsibly.
            </label>
            {errors.terms && (
              <span className={styles.termsError} role="alert">
                {errors.terms}
              </span>
            )}
          </div>
        ) : (
          <div className={styles.row}>
            <label className={styles.check}>
              <input defaultChecked type="checkbox" />
              Keep me signed in
            </label>
            <span className={styles.linkMuted}>Sessions refresh automatically</span>
          </div>
        )}

        <SmoothButton className="h-11 w-full text-[0.9375rem]" color="accent" loading={busy} type="submit" variant="solid">
          {isRegister ? 'Create account' : 'Sign in'}
        </SmoothButton>
      </form>

      <p className={styles.switchRow}>
        {isRegister ? (
          <>
            Already have an account?{' '}
            <Link className={styles.switchLink} href="/login/">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{' '}
            <Link className={styles.switchLink} href="/register/">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
