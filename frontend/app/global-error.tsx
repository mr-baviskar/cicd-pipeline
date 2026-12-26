'use client';

import { useEffect } from 'react';
import { ErrorPage } from '@/components/errors/ErrorPage';
import './globals.css';

const themeScript = `(function(){try{var s=localStorage.getItem('devsecops.theme');var t=(s==='light'||s==='dark')?s:'dark';var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;}catch(e){}})();`;

/**
 * Last line of defence: replaces the root layout when it (or a provider)
 * throws, so it must render its own <html>/<body> and cannot rely on the
 * ThemeProvider. The page therefore opts out of the theme switch.
 */
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ErrorPage
          code="500"
          eyebrow="Application error"
          title="The app failed to start"
          description="Something broke before the app could render. Reload the page, or head back home."
          detail={error.message || undefined}
          onRetry={reset}
          withTheme={false}
        />
      </body>
    </html>
  );
}
