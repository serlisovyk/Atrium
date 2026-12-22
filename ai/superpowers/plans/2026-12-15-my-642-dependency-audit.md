# Dependency audit in CI

**Goal:** MY-642. CI fails when a production dependency has a known `high` or `critical`
vulnerability, and the same check runs locally. What the audit finds today is closed in this task.
No application code changes.

**Decisions:** none new. Dependabot (`2026-12-15-dependabot-for-dependency-updates.md`) opens
updates; this check is the gate that stops a vulnerable lock file reaching `main`.

## Author's answers (issue, 2026-12-15)

1. A separate `audit` job in `.github/workflows/ci.yml`, no services and no build, not a step in
   `check`.
2. A root script `audit:deps` (`pnpm audit --prod --audit-level=high`). In `AGENTS.md` it goes into
   "Commands", not into "Verification": the result depends on the network and the date, and CI runs
   it on every push.
3. What is found now is closed in this task: a package update, or an `overrides` entry for a
   transitive dependency; only when no fix exists, an `ignoreGhsas` exception with its reason
   written here.
4. Dependabot alerts are switched on by the author in the repository settings; the README says so.

## What the audit found (2026-12-15)

Two `high` findings in production dependencies:

- `ws` 8.21.3, GHSA-37g9-w4hg-h9qr (memory exhaustion by pong responses), through
  `socket.io-client` > `engine.io-client` in `apps/web`. Fixed in `ws` 8.23.0; `engine.io-client`
  6.6.9 depends on `^8.23.0`. Closed by updating `engine.io-client` in `pnpm-lock.yaml` (no
  `package.json` change, the range allows it).
- `effect` 3.20.0, GHSA-7589-6fvf-x4pw (ReDoS in `Schema.TemplateLiteral`), through
  `@prisma/client` > `prisma` > `@prisma/config`, which pins `effect` exactly. The latest stable
  Prisma (7.10.1) still pins it, so no parent update fixes it. Closed by the override
  `effect@<3.22.1: ^3.22.1` (resolves to 3.22.6). Drop the override once a stable Prisma ships
  `@prisma/config` with `effect` >= 3.22.1.

Neither needs an `ignoreGhsas` exception, so the list of exceptions starts empty and is not added to
the config.

## Where pnpm 12 reads the settings

pnpm 10 and later read `overrides` and `auditConfig` from `pnpm-workspace.yaml` (the `pnpm` field of
`package.json` is not the place any more; this repo already keeps `allowBuilds` and `catalog`
there). The override goes into `pnpm-workspace.yaml`; a later exception goes under
`auditConfig.ignoreGhsas` in the same file, one GHSA per line; the style rules allow no comments in
the root configs, so the reason and the drop condition of an exception or an override are written in
the plan of the change that adds it.

## Changes

1. `package.json`: script `audit:deps`. `pnpm-workspace.yaml`: the `effect` override.
   `pnpm-lock.yaml`: the new `ws`, `engine.io-client` and `effect`. One `build:` commit.
2. `.github/workflows/ci.yml`: job `audit` (name "Dependency audit"), the same checkout, pnpm and
   Node steps and action versions as the other jobs, `pnpm install --frozen-lockfile`, then
   `pnpm audit:deps`. One `ci:` commit.
3. Docs, one `docs:` commit: `README.md` (the script, what the `audit` job checks, Dependabot alerts
   by hand), `AGENTS.md` "Commands", `ai/map.md` (the script and the four CI jobs),
   `ai/rules/security/auth-and-input.md` (a "Dependencies" section: the check and how an exception
   is added), this plan in the plans index.

## Verification

- `pnpm audit:deps` is green at the end (red before: the two findings above).
- The six checks of `AGENTS.md`; the API integration suite on throwaway containers (dependency
  versions changed).
- `ci.yml` validated with `actionlint`.
- Not checkable here: the `audit` job itself, it runs on the first push.
