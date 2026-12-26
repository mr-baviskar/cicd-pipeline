'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import SmoothButton from '@/components/smoothui/smooth-button';
import ThemeToggle from '@/components/smoothui/theme-toggle';
import { ScrollProgress } from '@/components/landing/ScrollProgress';
import { BackToTop } from '@/components/landing/BackToTop';
import { Reveal } from '@/components/landing/Reveal';
import { StatBand } from '@/components/landing/StatBand';
import { EndpointExplorer } from '@/components/landing/EndpointExplorer';
import { PipelineFlow } from '@/components/landing/PipelineFlow';
import { TechMarquee } from '@/components/landing/TechMarquee';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/lib/providers/theme';
import { useAuth } from '@/lib/providers/auth';
import { AUTHOR_NAME, AUTHOR_URL, GITHUB_URL, docsUrl, defaultBaseUrl } from '@/lib/config';
import { CI_CHECKS, HERO_META, TECH_STACK } from '@/lib/landing';
import styles from '@/components/landing/landing.module.css';

const NAV_LINKS = [
  { href: '#stack', label: 'Stack' },
  { href: '#pipeline', label: 'Pipeline' },
  { href: '#endpoints', label: 'Endpoints' },
  { href: '#ci', label: 'CI/CD' }
];

export default function LandingPage() {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, hydrated, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const apiBase = useMemo(() => defaultBaseUrl(), []);

  const signedIn = hydrated && isAuthenticated;
  const displayName = user?.name?.trim() || user?.email || 'Account';
  const initial = displayName.trim().charAt(0).toUpperCase();

  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/" aria-label="devsecops-platform home">
            <span className={styles.brandMark} aria-hidden="true">
              <Icon name="shield" size={17} />
            </span>
            devsecops-platform
          </Link>

          <nav className={styles.nav} aria-label="Sections">
            {NAV_LINKS.map((link) => (
              <a className={styles.navLink} href={link.href} key={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className={styles.headerActions}>
            <ThemeToggle
              onThemeChange={(value) => {
                if (value !== 'system') setTheme(value);
              }}
              showSystem={false}
              size="sm"
              theme={theme}
              variant="sun-moon"
            />

            {signedIn ? (
              <div className={styles.userChip}>
                <Link className={styles.userLink} href="/dashboard/" title={user?.email}>
                  <span className={styles.avatar} aria-hidden="true">
                    {initial}
                  </span>
                  <span className={styles.userName}>{displayName}</span>
                </Link>
                <button className={styles.logoutBtn} type="button" onClick={() => setConfirmLogout(true)}>
                  <Icon name="logOut" size={15} />
                  <span>Log out</span>
                </button>
              </div>
            ) : (
              <Link className={styles.signIn} href="/login/">
                Sign in
              </Link>
            )}
          </div>
        </div>
        <ScrollProgress />
      </header>

      <main className={styles.main} id="main-content">
        <div className={styles.content}>
          <section className={styles.hero} aria-labelledby="hero-heading">
            <div className={styles.heroBackdrop} aria-hidden="true" />
            <div className={styles.heroGrid}>
              <div className={styles.heroCopy}>
                <span className={styles.eyebrow}>DevSecOps platform</span>
                <h1 className={styles.headline} id="hero-heading">
                  Ship the API, the dashboard and the pipeline from one repository.
                </h1>
                <p className={styles.lead}>
                  An authenticated Task API, live health checks and CI that tests, scans and ships on every
                  push - all wired together in a single repo.
                </p>
                <ul className={styles.meta} aria-label="Core technologies">
                  {HERO_META.map((item) => (
                    <li className={styles.metaItem} key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className={styles.actions}>
                  <SmoothButton asChild color="accent" size="lg" variant="solid">
                    <Link href={signedIn ? '/dashboard/' : '/register/'}>
                      {signedIn ? 'Open the dashboard' : 'Create your account'}
                    </Link>
                  </SmoothButton>
                  <SmoothButton asChild color="neutral" size="lg" variant="outline">
                    {signedIn ? (
                      <Link href="/dashboard/console/">Open the API console</Link>
                    ) : (
                      <Link href="/login/">Sign in</Link>
                    )}
                  </SmoothButton>
                </div>
                {signedIn ? (
                  <p className={styles.actionNote}>
                    Signed in as <strong>{displayName}</strong>.
                  </p>
                ) : (
                  <p className={styles.actionNote}>No credit card, no setup - create an account and go.</p>
                )}
              </div>
            </div>
          </section>
        </div>

        <StatBand />

        <div className={styles.marqueeWrap}>
          <TechMarquee />
        </div>

        <div className={styles.content}>
          <Reveal>
            <section className={styles.section} id="stack" aria-labelledby="stack-heading">
              <span className={styles.eyebrow}>Stack</span>
              <h2 className={styles.sectionTitle} id="stack-heading">
                Real tech stack
              </h2>
              <p className={styles.sectionLead}>
                Everything below is implemented in this repository and runs in the CI/CD pipeline - no
                aspirational tooling.
              </p>
              <ul className={styles.stack}>
                {TECH_STACK.map((item) => (
                  <li className={styles.stackItem} key={item.layer}>
                    <span className={styles.stackLayer}>{item.layer}</span>
                    <span className={styles.stackTech}>{item.tech}</span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>

          <Reveal>
            <section className={styles.section} id="pipeline" aria-labelledby="pipeline-heading">
              <span className={styles.eyebrow}>CI / CD</span>
              <h2 className={styles.sectionTitle} id="pipeline-heading">
                From commit to production
              </h2>
              <p className={styles.sectionLead}>
                Every push to main runs the same six-stage pipeline. Scroll to follow the flow - each stage
                below is a real job in <code className={styles.code}>.github/workflows</code>.
              </p>
              <PipelineFlow />
            </section>
          </Reveal>

          <Reveal>
            <section className={styles.section} id="endpoints" aria-labelledby="endpoints-heading">
              <span className={styles.eyebrow}>Endpoints</span>
              <h2 className={styles.sectionTitle} id="endpoints-heading">
                API endpoints
              </h2>
              <p className={styles.sectionLead}>
                Every route below is implemented in this repository. Filter by method to see the surface -
                requests that change data need a bearer token from{' '}
                <code className={styles.code}>/api/auth/login</code>.
              </p>
              <EndpointExplorer />
            </section>
          </Reveal>

          <Reveal>
            <section className={styles.section} id="ci" aria-labelledby="ci-heading">
              <span className={styles.eyebrow}>Quality gates</span>
              <h2 className={styles.sectionTitle} id="ci-heading">
                What CI checks on every push
              </h2>
              <p className={styles.sectionLead}>
                The workflow in <code className={styles.code}>.github/workflows/ci.yml</code> runs these jobs on
                each pull request targeting main.
              </p>
              <ul className={styles.checks}>
                {CI_CHECKS.map((check) => (
                  <li className={styles.check} key={check}>
                    <span className={styles.checkMark} aria-hidden="true">
                      <Icon name="checkCircle" size={16} />
                    </span>
                    {check}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>

          <Reveal>
            <section className={styles.cta} aria-labelledby="start-heading">
              <div className={styles.ctaCard}>
                <div className={styles.ctaCopy}>
                  <span className={styles.eyebrow}>Start</span>
                  <h2 className={styles.sectionTitle} id="start-heading">
                    Try it yourself
                  </h2>
                  <p className={styles.sectionLead}>
                    {signedIn
                      ? 'Jump back into the dashboard to manage tasks and call authenticated endpoints, or read the generated API reference.'
                      : 'Create an account to manage tasks and call authenticated endpoints, or read the generated API reference first.'}
                  </p>
                </div>
                <div className={styles.actions}>
                  <SmoothButton asChild color="accent" size="lg" variant="solid">
                    <Link href={signedIn ? '/dashboard/' : '/register/'}>
                      {signedIn ? 'Open the dashboard' : 'Create your account'}
                    </Link>
                  </SmoothButton>
                  <SmoothButton asChild color="neutral" size="lg" variant="outline">
                    <a href={docsUrl(apiBase)} target="_blank" rel="noopener noreferrer">
                      Read the API docs
                    </a>
                  </SmoothButton>
                </div>
              </div>
            </section>
          </Reveal>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>
            © {new Date().getFullYear()} {AUTHOR_NAME} · devsecops-platform
          </span>
          <nav className={styles.footerLinks} aria-label="Footer">
            <Link className={styles.footerLink} href="/login/">
              Sign in
            </Link>
            <Link className={styles.footerLink} href="/register/">
              Register
            </Link>
            <a className={styles.footerLink} href={docsUrl(apiBase)} target="_blank" rel="noopener noreferrer">
              API docs
            </a>
            <a className={styles.footerLink} href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a className={styles.footerLink} href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
              {AUTHOR_NAME}
            </a>
          </nav>
        </div>
      </footer>

      <BackToTop />

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        text="You will be signed out of this device. You can sign back in at any time."
        confirmLabel="Log out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </div>
  );
}
