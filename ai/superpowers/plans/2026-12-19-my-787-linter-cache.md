# Linter cache: ESLint and Prettier in `pnpm lint` and `pnpm format:check`

**Goal:** MY-787. The full check chain runs several times per task; type-aware ESLint alone takes
about a minute. Only the root `package.json` scripts change; no spec (no product behavior changes),
no decision record applies.

## Changes

1. **Scripts** (`package.json`): `lint` and `lint:fix` get
   `--cache --cache-strategy content --cache-location node_modules/.cache/eslint/` (content
   strategy: mtimes change after a checkout or rebase in a worktree); `format` and `format:check`
   get `--cache` (default location `node_modules/.cache/prettier/`, metadata strategy: the content
   strategy is slower for Prettier).
2. **Not checked**: the cache lives in `node_modules`, which Prettier (via `.gitignore`) and ESLint
   (default and `globalIgnores`) already skip; nothing is added to git. CI starts from a fresh
   checkout, so it is unchanged.
3. **Docs** (`docs:` commit): the root scripts table of `README.md`; `ai/rules/tooling.md`: the
   cache, its limit with types (a type change in file A does not recheck an unchanged file B; CI
   without a cache catches it) and clearing it by hand (delete `node_modules/.cache/eslint` or
   `node_modules/.cache/prettier`). No automatic reset.

## Verification

Before and after on this branch, first and repeat run of `pnpm lint` and `pnpm format:check` (at
least twice each, with the load of other agents noted). A throwaway ESLint error and a throwaway
Prettier error in a changed file are still found on a repeat run, then reverted; `git status` is
clean after the runs. Then the checks of `AGENTS.md`.
