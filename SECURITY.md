# Security Policy

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report suspected vulnerabilities privately using GitHub's
[private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
(Repository → **Security** → **Report a vulnerability**), or email the
maintainer at the address on the GitHub profile of
[@mr-baviskar](https://github.com/mr-baviskar).

Please include:

- a description of the issue and its impact;
- steps to reproduce (proof-of-concept, request/response, logs);
- the affected component (backend, frontend, CI, Terraform, Kubernetes);
- any suggested remediation.

## What to expect

| Stage | Target |
| --- | --- |
| Acknowledgement of your report | within 3 business days |
| Initial assessment & severity triage | within 7 business days |
| Fix or mitigation plan | within 30 days for HIGH/CRITICAL |

We will keep you updated, credit you in the fix (unless you prefer to remain
anonymous) and coordinate disclosure once a fix is available.

## Supported versions

This is a demonstration platform; only the `main` branch (latest release) is
supported with security fixes.

## Scope

In scope: this repository's application code (`backend/`, `frontend/`), CI/CD
workflows (`.github/`), infrastructure as code (`terraform/`) and Kubernetes
manifests (`deploy/`).

Out of scope: findings that require a compromised developer machine or a
misconfigured third-party service, generic best-practice notes without a
demonstrated impact, and automated scanner output without a reproducible path.

## Our controls

The threat model, the controls in place and how to verify them are documented in
[docs/security.md](./docs/security.md).
