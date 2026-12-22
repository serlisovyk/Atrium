# One verification command: `pnpm verify` and `pnpm verify:full`

**Goal:** MY-795. The chain of `AGENTS.md` "Verification" is seven commands joined by `&&`: about
5.4 minutes on `main`, of which `format:check` is 73 s on a cold worktree cache (it checks ~6000
files) and the four static steps (`format:check`, `lint`, `lint:css`, `docs:check`) run one after
another though they do not depend on each other. A branch checks the format of the files it changed
(the pre-commit hook already formats every committed file), runs the static steps in parallel, and
one command replaces the long line in the docs. No spec: no behavior of the product changes. No
decision record applies (`full-chain-once-one-review` stays: the chain still runs once, last).

## Author's answers (2026-12-19, final)

- Two root commands: `pnpm verify` on a branch (format only of the files changed against `main`) and
  `pnpm verify:full` on `main` after the merge (the full `format:check`). CI keeps its own steps and
  the full `format:check`.
- A node script of our own in `scripts/verify/`, plain JS, no new dependency: `format:check`,
  `lint`, `lint:css`, `docs:check` in parallel; then `build` → `typecheck` → `test` one after
  another. A failed step is named, its whole output is shown, the exit code is non-zero; the
  sequential part does not start when a static step failed.
- Changed files as in `test:integration:affected`: from the merge base with `main` plus uncommitted
  and untracked, no deleted files; only what Prettier does not ignore (`--ignore-unknown`,
  `.prettierignore`); paths in batches (the Windows command line is short). A git failure fails
  loudly, never "nothing changed". A change of `.prettierrc`, `.prettierignore` or the Prettier
  version means the full `format:check`.
- Pure functions (file selection, batches, the summary) with tests, test first.
- Docs name one command: `AGENTS.md` "Verification", `ai/workflow.md`, `ai/prompts/*`,
  `ai/skills/merge.md` (`verify:full` there), `README.md`, `ai/map.md`.

## Decisions of the plan

1. **Place:** `scripts/verify/`, the way `scripts/api-affected/` is built: `verify.js` (entry: git,
   processes, printing; `run` catches its error and sets `process.exitCode`), `verify.runner.js`
   (the order of the steps; the executor is passed in, so the spec needs no process),
   `verify.utils.js`, `verify.constants.js`, the spec. The files import each other directly, no
   index; the `./` siblings go `utils` before `constants`. The root `vitest.config.js` already picks
   `scripts/**/*.spec.js` up.
2. **Pure functions** (`verify.utils.js`): `toBatches(files, limit)` (quoted paths per command line,
   at most `limit` characters, order kept), `readPrettierRange(packageJson)`,
   `needsFullFormat({ changed, baseRange, currentRange })` (`.prettierrc`, `.prettierignore` in the
   changed list, or the range of `prettier` differs), `buildFormatStep({ full, files })` (the
   `pnpm format:check` of a full run, or one `prettier --check --ignore-unknown` command per batch;
   no file: the step is skipped with a note), `summarize(results)` (lines and the exit code).
   `verify.runner.js`: `runChecks({ staticSteps, sequentialSteps, execute })`: the static steps at
   once, the sequence only when all of them passed, and it stops at the first failed step like `&&`;
   the steps after a failed one are reported as skipped.
3. **Changed files** (`verify.js`): `git merge-base main HEAD`, then
   `git diff --name-only --no-renames --diff-filter=d <base>` (committed, staged and unstaged
   changes against the base, without deleted files) and `git ls-files --others --exclude-standard`.
   Prettier itself drops the ignored and the unknown files (`--ignore-unknown`, `.prettierignore`).
   Any git failure throws, the script prints it and exits 1. The cache flag of `format:check` is
   kept off for the batches: the run is small and the cache of a cold worktree is empty.
4. **Parallel run:** `child_process.spawn` with `shell: true` (`pnpm` is a `.cmd` on Windows), the
   output of each step is kept in memory; a passed step prints one line with its time, a failed one
   prints its whole output after the others finished, then the summary. Nothing interleaves.
5. **The Prettier version** is compared by its range in the root `package.json` at the merge base
   and now; a lockfile-only bump of the same range is not seen (the full run in CI and `verify:full`
   on `main` catch it).
6. **Docs** (`docs:` commit): the command line in `AGENTS.md` "Verification" becomes `pnpm verify`
   with one line on `verify:full` and what each runs; `ai/workflow.md` step 8, `ai/prompts/task.md`,
   `ai/prompts/orchestrator.md`, `ai/skills/merge.md` (`verify:full` after the merge; the Dependabot
   branch runs it too), `README.md` scripts table, `ai/map.md` (the new folder),
   `ai/rules/tooling.md` if it names the chain. `ai/workflow.md` stays within the 80 lines of
   `docs:check`. The edits in files shared with MY-794 and MY-797 stay local.

## Steps

1. `verify.spec.js` with the cases below, seen failing; then utils, constants, runner, entry and the
   two root scripts, committed together (`feat:`).
2. Docs commit.

Cases: `toBatches` (empty, one batch, a split at the limit, order kept, a path with a space is
quoted, a single path longer than the limit gets a batch of its own); `needsFullFormat`
(`.prettierrc`, `.prettierignore`, a changed range, nothing); `buildFormatStep` (full, batches, no
files); `readPrettierRange`; `runChecks` (all pass: the order and the results; a static step fails:
the sequence is skipped and the other static steps still finish; a sequential step fails: the next
ones are skipped); `summarize` (the failed step is named, the exit code).

## Verification

The old chain once and `pnpm verify` once on the same commit, on a cold cache of this worktree, with
the times of both; they must agree. `pnpm verify:full` once. A deliberate failure (a badly formatted
changed file, a failing static step) shows the named step and a non-zero code. Long checks write
their whole output to `$TEMP/my-795-*.log`.
