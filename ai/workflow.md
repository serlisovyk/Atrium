# Task Workflow

End-to-end sequence for a task; each step links to its rules. What never bends: `AGENTS.md`.

## 1. Pick up the task

Read it in full: «Порядок», checklists, «Решения автора», "blocked by"; never start one whose
blockers are not `Done`. Check `ai/decisions/` and `ai/rules/scope.md` for what it would contradict.
If the scope is ambiguous or conflicts with a rule or a record, ask **before** writing anything, in
a plain chat message too, not only in a question tool: a restart loses what only the tool showed.

## 2. Branch

Off the latest `main`, in its own worktree (`ai/rules/git.md`, "Branches and worktrees").

## 3. Move the task to In Progress

When work starts, not when merely planned ("Tracker" in `AGENTS.md`).

## 4. Orient

Stop once you have what the task needs: `ai/map.md` and the map of the area in `ai/map/`; the
`ai/rules/*` and decision records of what you touch; the playbook in `ai/skills/`. Do not explore
the code when the map answers. Of `ai/superpowers/` read only the plan or spec you change.

## 5. Spec + plan: one commit, before code

- **Plan**: more than one or two files, or several reasonable approaches: what changes, how it is
  verified; cite decision records. A trivial single-file change needs none.
- **Spec**: observable behavior changes: an endpoint (route, shapes, status and error codes,
  validation, access) or what a screen shows and how it reacts to keyboard, errors and empty data.
- Files `<YYYY-MM-DD>-<slug>.md` (branch slug) in `ai/superpowers/plans/` and `specs/`; one commit.
  A «решить в плане» item: stop after it, hand the plan to the author, continue after approval.

## 6. Implement

Follow the plan, test first (`ai/rules/testing/`), in logical commits (`ai/rules/git.md`). A schema
change comes with its Prisma migration; a request or response change starts in `packages/shared`. If
the plan diverges from reality, update it in the same change. Between commits check only the touched
package: `pnpm --filter @atrium/<name> typecheck` and `test`, `pnpm exec eslint <paths>`; a change
in `packages/shared` or `packages/ui` also its dependents.

## 7. Docs in the same change

Only what the change made wrong, within `ai/rules/docs.md`: `README.md`; `ai/map.md` and `ai/map/`
(a package, module, folder, route, env variable, script or tooling file added, removed, renamed or
moved; a _planned_ mark replaced by what was built); `ai/rules/*`, `ai/skills/*`; a new
`ai/decisions/` record. A doc over its limit is trimmed here. All in the `docs:` commit.

## 8. Verify

- `pnpm verify` ("Verification" in `AGENTS.md`; lint and tests follow the change) runs **once**,
  last, after the fixes of steps 9–10; an edit after it means one more run (decision `full-chain-once-one-review`). Changed behavior has a test.
- An API change: `ai/rules/testing/manual-api-check.md`, errors included, and `test:integration:affected`.
- A web change used in the browser: desktop and 390 px, keyboard and mouse, both schemes, loading,
  empty and error states; headless Chrome if the built-in browser refuses `localhost`; never skip.

## 9. Definition of Done gate

Walk `ai/rules/definition-of-done.md` point by point; fix what fails.

## 10. Self-review

Follow `ai/skills/self-review.md` over `git diff main..HEAD`, line by line, **once**, by whoever
hands the branch to the author: the orchestrator in a batch (a subagent passes only step 9), else
the session itself. Fixes are folded into their commits (`ai/rules/git.md`).

## 11. Author approval: required stop

Report (step 12), set the task to `In Review`, stop. Nothing is merged or marked `Done` without the
author's explicit approval: silence and «Продолжай» are not a yes; an approval names the branch.
Requested changes go back through steps 6 to 10.

## 12. Report

The format: `ai/rules/definition-of-done.md` ("Report").

## 13. Merge

After approval: `ai/skills/merge.md`. A batch of parallel tasks: `ai/prompts/orchestrator.md`.
