# The workflow as a skeleton: `ai/workflow.md` links, the recipes live where they are used

**Goal:** MY-729. `ai/workflow.md` (221 lines) and `AGENTS.md` (218 lines, loaded into every
session) shrink to a skeleton of steps with links; every rule moves to one home, none is dropped.
Docs only: no code, no spec (no observable behavior changes).

**Decisions:** none new. The git rules follow `local-merge-without-pr`, `tests-commit-with-code` and
`small-issues-one-branch`. No `CONTRIBUTING.md` (author, 2026-12-16).

## Author's answers (task comment, 2026-12-18)

1. `ai/skills/merge.md`: after the push CI is not awaited (minutes are limited). The gate is the
   local checks on `main`; a red `main` is fixed at once with a follow-up commit.
2. `In Review`: the agent sets it when it stops at the author-approval gate; the workflow and both
   prompts say so.
3. The report format has one home: a «Report» section of `ai/rules/definition-of-done.md`. The
   workflow and `ai/prompts/task.md` link to it.
4. «Manual API check» moves out of `AGENTS.md` into `ai/rules/testing/manual-api-check.md`, listed
   in that folder's `README.md`; the workflow links to it in one line.

## Design: where each part goes

- `ai/rules/git.md` (new): branch and worktree, commits (Conventional Commits, test with its code,
  plan + spec first, `docs:` after code, review fixes folded, `--no-verify`, the model trailer),
  `main` (never committed on, linear, no force-push, local merge without a pull request, explicit
  approval).
- `ai/skills/merge.md` + `.claude/skills/merge/SKILL.md` (new): the merge after approval,
  `prisma generate`, push, `Done`, and the Dependabot pull requests.
- `ai/prompts/orchestrator.md`: the "Parallel work" section of the workflow (three tasks, shared
  files, ports, the subagent model, repo-wide changes alone, merge one at a time).
- `ai/rules/definition-of-done.md`: «Report» (the step 12 format, in Russian).
- `ai/rules/testing/manual-api-check.md` (new): the docker commands; the "applies once `apps/api`
  exists" note.
- `ai/rules/tooling.md` (new): the "Project Defaults" of `AGENTS.md` (package manager, packages,
  TypeScript pin, root configs, pre-commit). Its imports line is already
  `ai/rules/style/imports-and-exports.md`: not repeated.
- `README.md` keeps the full command list; `AGENTS.md` lists only what an agent runs.
- `ai/workflow.md`: 13 steps of 1-3 lines, at most 80 lines. `AGENTS.md`: at most 100 lines, a short
  "never bend" list linking `ai/rules/git.md`.
- Prompts, `ai/prompts/README.md`, `ai/skills/README.md`, `ai/map.md` (the `ai/` line) point to the
  new places.

## Steps (each is a commit)

1. This plan.
2. `docs:` the new homes: `git.md`, `tooling.md`, `manual-api-check.md`, «Report», `merge.md` +
   wrapper and index line.
3. `docs:` the skeleton: `ai/workflow.md`, `AGENTS.md`, the prompts and their README, `ai/map.md`.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, `README.md` and `ai/` (not
`ai/superpowers/`) resolves; the line limits above; a move map from every old section to its new
home in the report.
