# Contributing

Thanks for your interest in this project. This guide covers how to propose a
change and what CI expects before a PR can merge.

## Getting started

```bash
# 1. Clone and install
git clone https://github.com/mr-baviskar/cicd-pipeline.git
cd cicd-pipeline

# 2. Backend
cd backend && npm ci
cp .env.example .env        # then edit values
npm run prisma:migrate:dev  # create/apply the local schema
npm test

# 3. Frontend
cd ../frontend && npm ci
npm run typecheck && npm run lint && npm run test
```

The whole stack can be brought up locally with `docker compose up --build`.

## Branching and commits

- Branch from `main` and use a descriptive name, e.g.
  `feat/auth-lockout` or `fix/ingress-tls`.
- Follow [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`.
- Keep commits focused; one logical change per commit.

## Pull request checklist

Before opening a PR, make sure:

- [ ] `npm test` passes in `backend/` and `frontend/`.
- [ ] `npm run lint` and (`frontend/`) `npm run typecheck` pass.
- [ ] New behaviour is covered by tests; new endpoints are documented.
- [ ] No secrets, credentials or `.env` files are committed (Gitleaks runs in
      CI and on every commit via the pre-commit hook).
- [ ] IaC changes still pass `terraform fmt`/`validate`, Checkov and tfsec.
- [ ] Kubernetes/Helm changes still render (`kustomize build`, `helm template`).
- [ ] Documentation (`README.md`, `docs/`) is updated where relevant.

## Required status checks

CI enforces, as **required checks** on `main`:

| Check | What it does |
| --- | --- |
| Node CI | lint · unit + integration tests · coverage |
| Frontend CI | lint · typecheck · tests |
| Docker build & scan | Hadolint · Trivy (fails on HIGH/CRITICAL) · SBOM |
| Security | Gitleaks · CodeQL · Checkov · tfsec |
| K8s validate | `kustomize build` + `helm template` |
| Terraform plan | `fmt`/`validate` + plan |

A PR cannot merge until these are green. See
[docs/branch-protection.md](./docs/branch-protection.md) for the exact setup.

## Code style

- **Backend:** Express + Prisma, Zod validation at the edges, structured `pino`
  logging, no `console.log`. Errors flow through the central error handler.
- **Frontend:** Next.js App Router (static export), TypeScript strict, Tailwind.
- Keep changes small and focused; avoid unrelated refactors in a feature PR.

## Security

Found a vulnerability? **Do not open a public issue** — follow
[SECURITY.md](./SECURITY.md).
