import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useEffect, useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ApiProvider, useApi } from '@/lib/providers/api';
import { TOKEN_KEY, REFRESH_KEY } from '@/lib/config';

/* A minimal Response stand-in — only the fields lib/http.ts reads. */
function reply(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : status === 401 ? 'Unauthorized' : 'Error',
    text: async () => JSON.stringify(body)
  };
}

function Probe({ onUnauthorized }: { onUnauthorized?: () => void }) {
  const api = useApi();
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    api.setUnauthorizedHandler(onUnauthorized ?? null);
  }, [api, onUnauthorized]);

  return (
    <div>
      <span data-testid="status">{status}</span>
      <button
        type="button"
        onClick={async () => {
          const res = await api.request('GET', '/api/tasks', undefined, { silent: true });
          setStatus(String(res.status));
        }}
      >
        run
      </button>
    </div>
  );
}

const originalFetch = global.fetch;

describe('ApiProvider silent token refresh', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('rotates an expired access token and replays the request', async () => {
    localStorage.setItem(TOKEN_KEY, 'expired-access');
    localStorage.setItem(REFRESH_KEY, 'refresh-1');

    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/auth/refresh')) {
        return reply({ accessToken: 'new-access', refreshToken: 'new-refresh', user: { id: '1', email: 'a@b.c' } });
      }
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
      if (auth === 'Bearer expired-access') return reply({ error: { message: 'expired' } }, 401);
      return reply({ items: [] }, 200);
    });

    render(
      <ApiProvider>
        <Probe />
      </ApiProvider>
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('200'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(localStorage.getItem(TOKEN_KEY)).toBe('new-access');
    expect(localStorage.getItem(REFRESH_KEY)).toBe('new-refresh');
  });

  it('signs the user out when the refresh token is rejected', async () => {
    localStorage.setItem(TOKEN_KEY, 'expired-access');
    localStorage.setItem(REFRESH_KEY, 'bad-refresh');

    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith('/api/auth/refresh')) return reply({ error: { message: 'no' } }, 401);
      return reply({ error: { message: 'expired' } }, 401);
    });

    const onUnauthorized = vi.fn();
    render(
      <ApiProvider>
        <Probe onUnauthorized={onUnauthorized} />
      </ApiProvider>
    );

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    // The original 401 is surfaced when renewal is not possible.
    expect(screen.getByTestId('status').textContent).toBe('401');
  });
});
