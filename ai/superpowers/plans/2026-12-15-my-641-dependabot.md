# Dependabot: automatic dependency updates

**Goal:** MY-641. A weekly bot that sends small grouped updates of the npm dependencies and the
GitHub Actions, so the stack does not fall behind. No application code changes: one config file and
the docs.

**Decisions:** a new record, `2026-12-15-dependabot-for-dependency-updates.md`. It follows
`2026-12-04-local-merge-without-pr.md`: a bot pull request is merged locally, like any branch.

## Author's answers (issue, 2026-12-15)

1. Dependabot (`.github/dependabot.yml`), not Renovate: built into GitHub, no app to install.
2. Ecosystems `npm` (the pnpm workspace, directory `/`) and `github-actions`, weekly; patch and
   minor in one group, majors one by one; `typescript` above 6.0.x ignored;
   `open-pull-requests-limit: 3`; no dependency dashboard.
3. No automerge. A bot branch is fetched, checked, rebased and fast-forwarded into `main` locally,
   then `main` is pushed and the pull request closes itself. Written into `ai/workflow.md`.
4. The first bot pull request appears only after the config is on `main`: checked after the merge,
   not in this task.

## What the docs say (checked 2026-12-15)

- pnpm is the `npm` ecosystem (pnpm v7 to v12); only `pnpm-lock.yaml` is updated, no other lockfile
  appears.
- pnpm workspace catalogs are supported (changelog of 2025-02-04). This repo uses a `catalog:` in
  `pnpm-workspace.yaml` for the shared versions; the one `directory: "/"` entry covers the workspace
  and every package in it.
- `groups`: `patterns` (with `*`), `update-types` (`minor`, `patch`, `major`); a dependency lands in
  the first group it matches, one that matches none gets its own pull request. So a group with
  `update-types: [minor, patch]` leaves majors outside it, one pull request each.
- `ignore`: `dependency-name` with `update-types` (`version-update:semver-minor`,
  `version-update:semver-major`).
- `open-pull-requests-limit` counts version-update pull requests (default 5); security updates have
  a separate limit of 10.
- `cooldown` exists (`default-days`, `semver-*-days`); not used: not asked for.

## What Dependabot cannot do from the issue

- **Node in `engines` and `packageManager`** as separate pull requests: its docs list no support for
  either field in the npm ecosystem, so nothing is configured. The author bumps Node (`engines`, the
  `node-version` of the CI) and the pnpm pin by hand.
- **A dependency dashboard:** Renovate only, not wanted.
- **Automerge and a `prConcurrentLimit`-style start:** no automerge by decision; the limit is
  `open-pull-requests-limit`.
- Dependabot treats every `catalog:` entry as a production dependency, so no group uses
  `dependency-type`: groups go by name.

## Changes

1. `.github/dependabot.yml`: the two ecosystems, weekly on Monday, `open-pull-requests-limit: 3`
   each. npm groups (first match wins, so the named groups go before the catch-all): `nestjs`
   (`@nestjs/*`), `tanstack` (`@tanstack/*`), `prisma` (`prisma`, `@prisma/*`), `vitest` (`vitest`,
   `@vitest/*`), `types` (`@types/*`), `linters` (ESLint, its plugins and configs,
   `typescript-eslint`, Stylelint and its config, Prettier), `minor-and-patch` (everything else);
   each with `update-types: [minor, patch]`. Actions: one `minor-and-patch` group. `ignore` for
   `typescript`: minor and major. `commit-message.prefix` `build` and `ci`, so a bot commit follows
   Conventional Commits without a scope.
2. Docs, one `docs:` commit: `README.md` (CI section: how updates arrive, alerts and security
   updates switched on by the author in the repository settings), `ai/map.md` (the file),
   `ai/workflow.md` (merging a bot pull request), the decision record and its index line, this plan
   in the plans index.

## Verification

- The six checks of `AGENTS.md`.
- `.github/dependabot.yml` validated against the SchemaStore `dependabot-2.0.json` schema.
- Not checkable here: the bot itself (after the merge into `main`, the first pull request and that
  no TypeScript update above 6.0.x is proposed).
