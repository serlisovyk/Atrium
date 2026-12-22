# Verify: lint of the changed files, tests of the affected packages

**Goal:** MY-800. After MY-795 a first `pnpm verify` on a branch still runs the whole `lint` (2 to
4.7 min in a fresh worktree, its ESLint cache is empty and keyed by absolute paths) and the whole
`test` (3.3 to 4.2 min, every package for any change: a CSS edit ran 3100 API tests three times).
Both steps follow the files the branch changed, the way `format:check` does. No spec: the product
does not change.

## Author's answers (2026-12-20, final)

- One task, both steps, only `scripts/verify/` and the docs of the process.
- On a branch: `lint` of the changed files only, `test` of the affected packages only;
  `pnpm verify:full` on `main` runs everything as before. `build` and `typecheck` do not change
  (`typecheck` stays full).
- The price is accepted: a lint error in an unchanged file caused by an edit elsewhere is caught on
  `main`.

## Decisions of the plan

1. **Lint files.** The changed files with an extension ESLint checks (`js`, `cjs`, `mjs`, `ts`,
   `tsx`, `mts`), deleted files left out (`--no-renames`, so a rename is a new path plus a deleted
   one). The ignores of `eslint.config.js` are not copied: the command passes `--no-warn-ignored`,
   so ESLint drops `dist`, `generated`, `.claude` and the rest itself. The batch command is
   `pnpm exec eslint` with the cache flags of the `lint` script (the cache stays useful on a repeat
   run of the same worktree), paths in batches by `COMMAND_LIMIT`. No file: the step is skipped with
   a note, as in `format:check`.
2. **When a full lint is forced** (answers the open point): a change of `eslint.config.*` in the
   root, or of the version range of a lint dependency of the root `package.json` (any
   `devDependencies` entry with `eslint` in its name, plus `globals` and `typescript`, which the
   type-aware rules read), compared at the merge base and now, like the Prettier range.
   `pnpm-lock.yaml` does not force it: a lockfile changes with every dependency anywhere, so it
   would make most branches full; a bump only in the lockfile with the same range is a known gap
   that `verify:full` and CI catch, the same gap as the Prettier one in the decision
   `verify-formats-changed-files`. A `tsconfig` change does not force it either (not asked;
   `typecheck` is full).
3. **The package graph** (answers the open point): read from the `package.json` files of `apps/*`
   and `packages/*` (`name`, and the `@atrium/*` entries of `dependencies` and `devDependencies`),
   not from `pnpm --filter "...[main]"`: it is a pure function over data (testable with no git and
   no pnpm), costs no process start, and sees the uncommitted and untracked files, which the pnpm
   selector needs extra flags for. A package is affected by a changed file under its folder and by a
   change of any package it depends on, taken transitively.
4. **Test selection** (pure function over the changed list, deleted files included: removing a file
   of a package changes its tests):
   - `apps/web` → web; `apps/api` → api; `packages/ui` → ui and web (its dependent in the graph);
   - `packages/shared` → every package, a named exception to the graph (`ui` does not import it, yet
     the contract is shared: the same call as `FULL_SUITE_FOLDERS` of `api-affected`);
   - `scripts/` → `test:scripts` only;
   - a root config file (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig*`,
     `vitest.config*`, `eslint.config*`) → everything: every package and `test:scripts`, as one
     `pnpm test`;
   - docs only (`ai/`, `*.md`) and any other file outside a package → nothing; with nothing selected
     the step is skipped with a note. The step runs `pnpm --filter <name> ... test` once, plus
     `pnpm test:scripts` when `scripts/` changed, and its detail names the packages
     (`@atrium/ui, @atrium/web`). Few package names: no batching needed there.
5. **Lines in the output.** `format:check (3 changed file(s))`, `lint (3 changed file(s))` or
   `(all files)`, `test (@atrium/web)` or `(all packages and scripts)`; a skipped one says
   `no changed files` or `no affected package`.
6. **`--full`** keeps `pnpm lint` and `pnpm test` unchanged.
7. **Decision record:** not an addition to `2026-12-19-verify-formats-changed-files.md`: that record
   is about the format and is near its 50 lines. A new record
   `2026-12-20-verify-lints-and-tests-the-change.md` states the lint and test selection, the
   forced-full triggers, the accepted gap, and that the older record keeps the format part (refines,
   does not reverse).

## Steps

1. This plan, one commit.
2. Tests first in `scripts/verify/verify.spec.js`, seen red: file to lint list (extensions, ignored
   kinds, deleted files out, batches by the limit, none), forced full lint (config file, lint range,
   other range untouched), file to package selection (every row of item 4, rename across packages,
   deleted file, docs only, none), the lint and test steps. Then `verify.constants.js`,
   `verify.utils.js`, `verify.js`: one `feat:` commit.
3. One `docs:` commit: `AGENTS.md` "Verification", `README.md` scripts table, `ai/workflow.md` step
   8, `ai/skills/merge.md`, `ai/prompts/task.md` (wait for the completion notice of a long check,
   never poll its log), the decision record and its index line.
4. Measure `pnpm verify` cold in throwaway worktrees (a CSS edit in `apps/web`, a one-line edit in
   `apps/api`), before on `main` and after on this branch; check `--full` and a `packages/shared`
   edit by hand; run `pnpm verify` once on the branch, last.
