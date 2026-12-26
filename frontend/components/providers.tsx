'use client';

import { ThemeProvider } from '@/lib/providers/theme';
import { ToastProvider } from '@/lib/providers/toast';
import { ApiProvider } from '@/lib/providers/api';
import { AuthProvider } from '@/lib/providers/auth';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ApiProvider>
          <AuthProvider>{children}</AuthProvider>
        </ApiProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
