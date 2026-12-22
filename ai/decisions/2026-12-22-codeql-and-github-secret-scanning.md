# CodeQL analyses the code, GitHub scans for secrets

Date: 2026-12-22 · Status: accepted

## Context

CI checked the dependencies (`pnpm audit:deps`) but not the code of Atrium, and nothing looked for a
committed secret. The repository is public, so GitHub's code scanning and secret scanning are free.

## Decision

- CodeQL analyses `javascript-typescript` without a build, in its own workflow: on a push to `main`,
  once a week (new queries reach unchanged code) and by hand.
- The query suite is `security-extended`: the default one misses lower-severity problems.
- Generated code and tests are left out in `.github/codeql/codeql-config.yml`: neither is fixed by
  hand in response to a finding, or ships to a user.
- Secrets are GitHub's secret scanning with push protection, switched on in the repository settings,
  not in a file of the repository.
- A finding does not fail CI: it is an alert on GitHub, handled as `ai/rules/security/` says.

## Consequences

- A vulnerability is seen after the merge into `main`, or before it by a run started by hand.
- Secret scanning knows the formats of known providers; a password or a secret of our own, such as
  the JWT secret, is not recognised. `.env*` in `.gitignore` is what keeps those out.
- Rejected: gitleaks. It would be one more tool in CI and the pre-commit hook for the formats GitHub
  already recognises.
