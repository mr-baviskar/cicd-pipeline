'use client';

import { useEffect } from 'react';
import { ErrorPage } from '@/components/errors/ErrorPage';

export default function RouteError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the failure for local debugging; production has no console sink.
    console.error(error);
  }, [error]);

  return (
    <ErrorPage
      code="500"
      eyebrow="Something went wrong"
      title="We hit an unexpected error"
      description="This screen failed to render. You can retry the action, or return home and try again."
      detail={error.message || undefined}
      onRetry={reset}
    />
  );
}
