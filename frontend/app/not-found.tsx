import type { Metadata } from 'next';
import { ErrorPage } from '@/components/errors/ErrorPage';

export const metadata: Metadata = {
  title: 'Page not found · DevSecOps Platform',
  description: 'The page you were looking for does not exist.'
};

export default function NotFound() {
  return (
    <ErrorPage
      code="404"
      eyebrow="Error 404"
      title="This page could not be found"
      description="The link may be broken, or the page may have moved. Head back to the landing page or jump straight into the dashboard."
    />
  );
}
