# The full chain once per hand-over, one line-by-line review

Date: 2026-12-19 · Status: partly superseded by 2026-12-20-agent-self-review-one-check-per-merge-batch.md

## Context

The full chain (`AGENTS.md`, "Verification") takes about 4.5 minutes: tests about 2.5 (web 124 s,
api 44 s), and one package alone takes about 1 minute (api) or 2.5 (web). It ran five to seven times
per task: during the work, before the hand-over, after the subagent's review fixes, after the
orchestrator's, after the rebase at merge, and again on `main`, though after `--ff-only` the tree of
`main` is the one just checked. The diff was also read line by line twice by the same list, by the
subagent and by the orchestrator. Three subagents running the full tests at once slow each other
(web 124 s alone, 190 to 200 s under load). That was 25 to 30 minutes of checks per task.

## Decision

- During the work only the touched package is checked (`typecheck`, `test`, `eslint` of the paths);
  a change in `packages/shared` or `packages/ui` also checks the packages that use it.
- The full chain runs once, before the report, after the review fixes; an edit after it means one
  more full run, and the report names the chain that passed last and its commit.
- The diff is read line by line once, by whoever hands the branch to the author: the orchestrator in
  a batch, the session itself when it works alone. A subagent of a batch passes only the gate of
  `ai/rules/definition-of-done.md`.
- At merge the checks are not repeated on the branch after the rebase. The full chain runs once on
  `main` after `--ff-only` (with `prisma generate`), and not at all when the rebase brought no new
  commits.

## Consequences

- About 10 to 14 minutes of checks per task, together with the linter cache.
- A change in `packages/shared` or `packages/ui` that breaks another package is caught by the full
  chain before the hand-over, not during the work.
- A red `main` after the merge is fixed at once with a follow-up commit, as before.
- Rejected: keeping the repeats as a safety net (they re-checked an unchanged tree); skipping the
  full chain before the hand-over (a break across packages would reach the author).
