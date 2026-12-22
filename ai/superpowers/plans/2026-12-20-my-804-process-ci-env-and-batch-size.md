# Process: CI variables for the agent's integration run, a batch of tasks of similar size

**Goal:** MY-804. Two lessons of batch 17. (1) An integration test of MY-746 signed a token with the
secret of `TEST_ENV`: green with the agent's variables, always red on `main` with those of CI
(`JWT_ACCESS_SECRET` differs), ~10 minutes to fix and rebuild `main`. (2) MY-746 and MY-744 were
ready in ~13 minutes and waited ~20 more for the big MY-770 (69 files), because they were merged
together: the biggest task sets the pace of the batch. Docs only, no spec.

## Author's answers (2026-12-20, final)

- Both points accepted after batch 17.

## Decisions of the plan

1. **CI variables** (`ai/rules/testing/manual-api-check.md`, one home): a second sample line, the
   integration suite on the agent's own containers with the variables of the "Integration tests" job
   of `.github/workflows/ci.yml`; `DATABASE_URL` and `REDIS_URL` are the agent's own ports. Only the
   values of the variables, not the CI runner: time and cache stay the same. One clause says why: a
   test that reads `TEST_ENV` instead of the app's config passes with the agent's variables and
   fails in CI.
2. **Task template** (`ai/prompts/task.md`): the integration sentence points to that sample; the
   fact is not repeated.
3. **Batch size** (`ai/prompts/orchestrator.md`, "1. Pick a batch"): a batch is tasks of similar
   size (files, steps of «Что сделать»); a task clearly bigger than the rest is merged on its own,
   with its own check of `main`, the small ones as soon as they are ready and approved.
4. **Merge side** (`ai/skills/merge.md`, "Several branches approved at once"): one clause that a
   clearly bigger task is not waited for, pointing to the orchestrator prompt; no second statement
   of the rule.
5. Shared file: one index line in `ai/superpowers/plans/README.md`. `ai/skills/self-review.md` is
   not touched (MY-771).

## Steps

1. This plan and its index line, one commit.
2. `docs:` the sample, the template line, the batch rule, the merge clause.
3. Self-review of the own diff, `pnpm verify` once.
