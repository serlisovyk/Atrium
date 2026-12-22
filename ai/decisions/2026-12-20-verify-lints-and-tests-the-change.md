# A branch lints its changed files and tests its affected packages

Date: 2026-12-20 · Status: partly superseded by
2026-12-20-agent-self-review-one-check-per-merge-batch.md

## Context

After the format step went to the changed files (`verify-formats-changed-files`), the first
`pnpm verify` of a branch was still 7 to 10 minutes against 3.7 on `main`: `lint` ran the whole repo
on an empty ESLint cache (2 to 4.7 minutes in a fresh worktree, the cache keys are absolute paths)
and `test` ran every package for any change (a CSS edit ran 3100 API tests). The pre-commit hook
already lints every committed file with `eslint --fix`.

## Decision

- On a branch `pnpm verify` lints the files changed against the merge base with `main` that ESLint
  checks (`js`, `cjs`, `mjs`, `ts`, `tsx`, `mts`; deleted left out, ignores left to ESLint), and
  tests the packages the change reaches: the package of a changed file and every package that
  depends on it through `@atrium/*` in the `package.json` files; `packages/shared` selects every
  package; `scripts/` selects the script specs; a root config file (`package.json`, lockfile,
  workspace file, `tsconfig*`, `vitest.config*`, `eslint.config*`) selects everything; docs and
  files outside a package select nothing. `build` and `typecheck` stay full.
- A change of `eslint.config.*` or of the range of a lint dependency in the root `package.json`
  (`eslint*`, `globals`, `typescript`) lints every file.
- `pnpm verify:full` on `main` and CI keep the whole lint and every test.
- Accepted gap: a lint error in an unchanged file caused by an edit elsewhere (a type-aware rule),
  and a lint dependency bumped only in the lockfile, are seen on `main` by `verify:full`, not on the
  branch.

## Consequences

- This refines `verify-formats-changed-files` for lint and test; the format part of that record
  stands.
- It narrows `full-chain-once-one-review`: `pnpm verify:full` on `main` after the fast-forward
  always runs, also when the rebase brought no new commits, because the branch no longer ran the
  whole lint and every package's tests. The rest of that record stands.
- Do not "restore" the whole lint or every test on a branch: the hook covers the lint of committed
  files and `verify:full` runs the rest once, on `main`.
- Rejected: `pnpm --filter "...[main]"` for the graph (a process, and the uncommitted files need
  extra flags); a lockfile change forcing a full lint (it changes with every dependency, so most
  branches would be full).
