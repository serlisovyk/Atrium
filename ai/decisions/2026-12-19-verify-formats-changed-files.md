# A branch checks the format of its changed files only

Date: 2026-12-19 · Status: accepted

## Context

`format:check` looked at about 6000 files: 70 s and more in a fresh worktree, whose Prettier cache
is empty, against 0.25 s for the files a branch changed. The pre-commit hook (`lint-staged`) already
runs `prettier --write` on every committed file, and `--no-verify` is forbidden (`ai/rules/git.md`),
so on a branch the full check finds nothing the changed files do not show.

## Decision

- `pnpm verify` (`scripts/verify/`) is the chain of `AGENTS.md` "Verification" in one command. On a
  branch its `format:check` covers the files changed against the merge base with `main`, committed
  or not, untracked included, deleted left out; the static steps run in parallel.
- `pnpm verify:full`, run on `main` after a merge, and CI keep the full `format:check`.
- A change of `.prettierrc`, `.prettierignore` or of the range of `prettier` in the root
  `package.json` makes `pnpm verify` check every file.
- Known gap: a Prettier bump only in `pnpm-lock.yaml`, with the same range, is not seen on a branch;
  `verify:full` and CI catch it.

## Consequences

- The chain of `full-chain-once-one-review` is now `pnpm verify` on a branch and `pnpm verify:full`
  on `main`; the rule that it runs once, last, is unchanged: this refines that record, it does not
  reverse it.
- Do not "restore" the full check on a branch: it costs minutes and the hook already covers it.
- Rejected: a package for the parallel run (`concurrently`, `npm-run-all2`): a dependency for a few
  lines of code.
