import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { CONSENT_KEY } from '@/lib/config';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

describe('CookieConsent', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows the notice when no choice is stored yet', () => {
    render(<CookieConsent />);
    expect(screen.getByRole('region', { name: 'Cookie consent' })).toBeInTheDocument();
  });

  it('stays hidden once a choice is already stored', () => {
    window.localStorage.setItem(CONSENT_KEY, 'all');
    render(<CookieConsent />);
    expect(screen.queryByTestId('cookie-consent')).toBeNull();
  });

  it('persists the choice and dismisses on accept all', () => {
    render(<CookieConsent />);
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('all');
    expect(screen.queryByTestId('cookie-consent')).toBeNull();
  });

  it('stores the essential-only choice', () => {
    render(<CookieConsent />);
    fireEvent.click(screen.getByRole('button', { name: 'Essential only' }));
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('essential');
  });
});
