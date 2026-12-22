# The full chain once per hand-over, one line-by-line review

**Goal:** MY-788. Docs only: the checks and the review stop repeating. The author's decision is a
dated record in `ai/decisions/` (`2026-12-19-full-chain-once-one-review.md`), with the numbers that
justify it.

## Changes (one `docs:` commit)

1. `ai/workflow.md` step 6: during work only the touched package (`typecheck`, `test`,
   `pnpm exec eslint <paths>`); a change in `packages/shared` or `packages/ui` also checks its
   dependents. Step 8: the full chain once, after the review fixes; a later edit means one more full
   run. Step 10: one line-by-line review, by whoever hands the branch to the author (the
   orchestrator in a batch, the session itself when alone).
2. `AGENTS.md` "Verification": run once before hand-over; points to the workflow for the rest.
3. `ai/skills/self-review.md`, `ai/prompts/task.md`, `ai/prompts/orchestrator.md` step 5: a subagent
   in a batch passes the gate of `ai/rules/definition-of-done.md` only; the orchestrator reads the
   diff.
4. `ai/skills/merge.md`, `ai/prompts/orchestrator.md` step 6: no checks after the rebase on the
   branch; the full chain once on `main` after `--ff-only` (with `prisma generate`); skipped if the
   rebase brought no new commits. The integration suite of the API stays before the push.
5. `ai/rules/definition-of-done.md` "Report": which chain passed last, on which commit.
6. The decision record and its line in `ai/decisions/README.md`.

Untouched: the plan commit, manual checks, TDD, the linter cache (MY-787).

## Verification

`pnpm docs:check`, `pnpm format:check`, then the full chain once; a grep of `ai/`, `AGENTS.md`,
`CLAUDE.md` and `.claude/skills/` for every place that says when to run the chain or the review.
