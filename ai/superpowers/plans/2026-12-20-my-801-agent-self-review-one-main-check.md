# Process: the agent's self-review and one check of `main` for several merges

**Goal:** MY-801. A batch showed a second round of fixes on every task (rules already written in
`ai/rules` and `ai/skills/self-review.md` that the agent never walked, because the template leaves
the line-by-line read to the orchestrator) and sequential checks of `main` (`verify:full` and the
integration suite after every fast-forward, ~5 to 7 minutes each). Docs only, no spec.

## Author's answers (2026-12-20, final)

- Both ideas approved. The orchestrator's line-by-line review stays the gate; the agent's
  self-review does not replace it.

## Decisions of the plan

1. **Self-review by the agent.** In `ai/prompts/task.md`, after the Definition of Done walk and
   before the report, the agent walks `ai/skills/self-review.md` over `git diff main...HEAD` and
   `git log --stat main..HEAD`, folds each hit into its commit (`--fixup` + autosquash), and the
   report gets a line "Самопроверка: что нашёл и исправил". The sentence "yours only when no
   orchestrator hands the branch over" changes to: the agent's pass comes first in both cases, the
   orchestrator's read of a batch stays the gate. Same wording in `ai/workflow.md` step 10,
   `ai/prompts/orchestrator.md` step 5, the intro of `ai/skills/self-review.md` and the report list
   of `ai/rules/definition-of-done.md`.
2. **One check of `main` for several approved branches.** In `ai/skills/merge.md` and
   `ai/prompts/orchestrator.md` step 6: when the author approved several branches at once, each is
   rebased and fast-forwarded one by one; `pnpm verify:full` and the API integration suite run once
   on the resulting `main`, before the push. A failure: find the branch (by the packages it affects,
   or by checking out the intermediate commit), fix it in that branch, redo the merge. One approved
   branch: as before. A flaky test green on a rerun: rerun only the failed package's tests and note
   it in the tracker comment.
3. **Decision record** `2026-12-20-agent-self-review-one-check-per-merge-batch.md`; it narrows
   "after each merge" of `full-chain-once-one-review` and `verify-lints-and-tests-the-change`: the
   status of the first stays `partly superseded` (its point about the self-review and the merge
   check), the second gets the same status line; index lines updated.

## Steps

1. This plan, one commit.
2. `docs:` the self-review step (task template, workflow, orchestrator step 5, self-review playbook,
   definition of done).
3. `docs:` one main check for several approved branches (merge playbook, orchestrator step 6).
4. `docs:` the decision record, statuses of the older records, index.
5. `pnpm docs:check`, `pnpm verify` once, self-review of the own diff.
