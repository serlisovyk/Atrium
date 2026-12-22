# Dependabot for dependency updates

Date: 2026-12-15 · Status: accepted

## Context

Dependencies were updated by hand, so majors and security fixes piled up. A bot has to open small
updates on a schedule. The candidates were Renovate and Dependabot.

## Decision

- Dependabot, configured in `.github/dependabot.yml`: the `npm` ecosystem (the pnpm workspace) and
  `github-actions`, weekly, at most three open pull requests each.
- Minor and patch updates arrive in groups by name (`@nestjs/*`, `@tanstack/*`, Prisma, Vitest,
  `@types/*`, the linters and Prettier, then everything else); a major update is a pull request of
  its own.
- `typescript` minor and major updates are ignored: it stays on 6.0.x until `typescript-eslint`
  supports a newer one. `socket.io` is ignored too: `@nestjs/platform-socket.io` pins an exact
  version, and a second copy breaks the adapter; it moves by hand together with NestJS.
- Major updates of `@nestjs/*` are ignored: the packages move to a new major together, by hand, once
  `nestjs-zod` supports it (5.6 stops at NestJS 11). Those of `@types/node` are ignored too: the
  types follow the major of Node the project runs on.
- No automerge: a bot pull request is merged locally like any branch (`ai/skills/merge.md`, "A
  Dependabot pull request").

## Consequences

- No app to install; Dependabot is part of GitHub, and the lock file stays the only one,
  `pnpm-lock.yaml`.
- It handles pnpm `catalog:` entries but treats each as a production dependency, so groups go by
  name, never by dependency type.
- It does not update Node (`engines`, the CI `node-version`) or the `packageManager` pin: the author
  bumps them by hand.
- It has no dependency dashboard.
- Rejected: Renovate (understands `catalog:` and `packageManager`, has a dashboard and automerge,
  but needs an app installed and brings a second config format for little gain here).
