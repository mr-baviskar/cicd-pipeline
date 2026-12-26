import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { AppShell } from '@/components/layout/AppShell';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { THEME_KEY } from '@/lib/config';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', display: 'swap' });

const siteUrl = 'https://cicdflow.vercel.app';
const description =
  'Live health, metrics and Task API console for the DevSecOps platform - a Next.js (App Router) front end for the Task/Notes API.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'DevSecOps Platform Dashboard',
  description,
  applicationName: 'DevSecOps Platform',
  authors: [{ name: 'Yash Baviskar', url: 'https://github.com/mr-baviskar' }],
  openGraph: {
    type: 'website',
    siteName: 'DevSecOps Platform',
    title: 'DevSecOps Platform Dashboard',
    description,
    url: siteUrl,
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'DevSecOps Platform - ship the API, the dashboard and the pipeline from one repository'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DevSecOps Platform Dashboard',
    description,
    images: ['/og.png']
  }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' }
  ]
};

// Pre-hydration theme resolution: runs before first paint so there is no flash
// of the wrong theme. Mirrors the logic in ThemeProvider exactly.
const themeScript = `(function(){try{var k='${THEME_KEY}';var s=localStorage.getItem(k);var t=(s==='light'||s==='dark')?s:'dark';var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.variable} ${mono.variable}`}>
        <Providers>
          <AppShell>{children}</AppShell>
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
