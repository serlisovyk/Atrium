# pnpm workspaces, no task runner

Date: 2026-12-04 · Status: accepted

## Context

The repo holds a few apps and packages that must be linked locally and checked together. A package
manager's workspaces alone, or a task runner on top of them, were the options.

## Decision

- pnpm workspaces: `pnpm-workspace.yaml` lists `packages/*` and `apps/*`; an app depends on a package
  through `workspace:*`.
- `packageManager` in the root `package.json` pins the pnpm version, `engines` asks for Node 24 or
  newer; `pnpm-lock.yaml` is the only lockfile.
- Root scripts call pnpm directly (`pnpm -r build`, `pnpm -r test`); one package is addressed with
  `pnpm --filter`. No task runner.
- Every tooling devDependency and config (ESLint, Prettier, Stylelint, the base tsconfig, Husky and
  lint-staged) lives once in the root.

## Consequences

- pnpm's strict `node_modules` fails a phantom import: a package uses only what its own
  `package.json` declares.
- Commands in the docs, CI and Linear issues are `pnpm ...`; CI installs with
  `pnpm install --frozen-lockfile`.
- A `package-lock.json` or `yarn.lock` that appears is a mistake: remove it.
- Rejected: a task runner such as Nx or Turborepo (a task graph and a cache cost more configuration
  than they save for this number of packages). Adding one needs the author's explicit ask and a new
  record.
