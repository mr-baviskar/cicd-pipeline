// Landing page content. Kept in one module so the data stays accurate (stat
// counters derive from these arrays) and can be unit-tested without rendering.

export type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
export type MethodFilter = 'ALL' | Method;

export interface EndpointSpec {
  method: Method;
  path: string;
  note: string;
}

export const ENDPOINTS: EndpointSpec[] = [
  { method: 'POST', path: '/api/auth/register', note: 'Create an account' },
  { method: 'POST', path: '/api/auth/login', note: 'Exchange credentials for a JWT' },
  { method: 'GET', path: '/api/tasks', note: 'List tasks with filters and sorting' },
  { method: 'POST', path: '/api/tasks', note: 'Create a task' },
  { method: 'PATCH', path: '/api/tasks/:id', note: 'Update a task' },
  { method: 'DELETE', path: '/api/tasks/:id', note: 'Delete a task' },
  { method: 'GET', path: '/health', note: 'Service status, uptime and dependencies' },
  { method: 'GET', path: '/metrics', note: 'Prometheus metrics' }
];

export const METHOD_FILTERS: MethodFilter[] = ['ALL', 'GET', 'POST', 'PATCH', 'DELETE'];

/** Filter the endpoint list by HTTP method (or return everything for ALL). */
export function filterEndpoints(endpoints: EndpointSpec[], filter: MethodFilter): EndpointSpec[] {
  return filter === 'ALL' ? endpoints : endpoints.filter((endpoint) => endpoint.method === filter);
}

export const CI_CHECKS: string[] = [
  'Backend: lint, tests and coverage gates - lines, statements and functions at or above 80%, branches at or above 75%.',
  'Frontend: lint, typecheck and unit tests.',
  'Docker: Hadolint on each Dockerfile, an image build, a Trivy HIGH/CRITICAL scan and a Syft SBOM.',
  'Security: Gitleaks secret scan, npm audit, Checkov and tfsec for Terraform, and a Trivy filesystem scan.',
  'Kubernetes manifests validated; Terraform planned for dev, staging and prod.',
  'A Docker Compose integration test and a k6 smoke load test.'
];

// Mirrors the README "Tech stack" table. Only layers that actually exist in
// this repository are listed — nothing aspirational.
export interface StackItem {
  layer: string;
  tech: string;
}

export const TECH_STACK: StackItem[] = [
  { layer: 'Backend', tech: 'Node.js 20, Express 4, Prisma ORM' },
  { layer: 'Frontend', tech: 'Next.js 15 (App Router, static export), React 19, TypeScript' },
  { layer: 'Database', tech: 'PostgreSQL 16' },
  { layer: 'Auth', tech: 'JWT (access + refresh), bcrypt, zod validation, rate limiting, helmet' },
  { layer: 'Observability', tech: 'pino JSON logs, prom-client metrics, OpenTelemetry tracing' },
  { layer: 'API docs', tech: 'OpenAPI 3.0.3 + Swagger UI at /docs' },
  { layer: 'Testing', tech: 'Jest + Supertest, Vitest + React Testing Library, k6 load tests' },
  { layer: 'Containers', tech: 'Docker multi-stage, Alpine, non-root, healthcheck' },
  { layer: 'CI/CD', tech: 'GitHub Actions (reusable workflows), GitHub OIDC, semantic-release' },
  { layer: 'DevSecOps', tech: 'CodeQL, Trivy, Gitleaks, Hadolint, Checkov, tfsec, Syft SBOM, Cosign' },
  { layer: 'Infrastructure', tech: 'Terraform (3 environments), AWS VPC, ALB, ECS Fargate, RDS, Secrets Manager' },
  { layer: 'Kubernetes', tech: 'Helm, Kustomize, Argo CD (GitOps)' },
  { layer: 'Monitoring', tech: 'Prometheus, Grafana, Loki, Alertmanager, Jaeger' }
];

// Short, real list for the hero meta strip. Each item exists in this repo.
export const HERO_META = ['Next.js 15', 'React 19', 'Express 4', 'PostgreSQL 16', 'GitHub Actions'];

// The delivery pipeline, in order. Drives the scroll-linked flow diagram.
export interface PipelineStep {
  key: string;
  title: string;
  detail: string;
  icon: string;
}

export const PIPELINE_STEPS: PipelineStep[] = [
  { key: 'commit', title: 'Commit', detail: 'Push to main triggers the pipeline.', icon: 'github' },
  { key: 'build', title: 'Build', detail: 'Multi-stage Docker images for the API and the UI.', icon: 'server' },
  { key: 'test', title: 'Test', detail: 'Jest + Supertest, Vitest + RTL and a k6 smoke load test.', icon: 'checkCircle' },
  { key: 'scan', title: 'Scan', detail: 'CodeQL, Trivy, Gitleaks, Hadolint and Checkov.', icon: 'shield' },
  { key: 'sign', title: 'Sign', detail: 'Cosign keyless signing plus a Syft SBOM attestation.', icon: 'lock' },
  { key: 'deploy', title: 'Deploy', detail: 'Argo CD GitOps rollout to Kubernetes.', icon: 'bolt' }
];

export interface HeroStat {
  label: string;
  value: number;
  suffix?: string;
}

// Counts derive from the arrays above so they never drift out of date.
export const HERO_STATS: HeroStat[] = [
  { label: 'API endpoints', value: ENDPOINTS.length },
  { label: 'CI/CD gates', value: CI_CHECKS.length },
  { label: 'Stack layers', value: TECH_STACK.length },
  { label: 'Container images', value: 2 }
];

// Infinite marquee strip — real tools used in this repository.
export const MARQUEE_ITEMS = [
  'Next.js',
  'React 19',
  'TypeScript',
  'Express',
  'Prisma',
  'PostgreSQL',
  'Docker',
  'Kubernetes',
  'Helm',
  'Terraform',
  'GitHub Actions',
  'Argo CD',
  'Prometheus',
  'Grafana',
  'OpenTelemetry',
  'Trivy',
  'Cosign',
  'Gitleaks'
];
