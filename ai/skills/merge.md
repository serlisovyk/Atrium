---
name: merge
description: Merge an approved task branch into main locally, or a Dependabot pull request. Use only after the author's explicit approval of that branch.
---

# Merge into `main`

Locally, no pull request (`ai/rules/git.md`). Only after the author's explicit approval of that
branch; one branch at a time, the checks of `main` once per approval round (below).

## A task branch

```bash
git switch main
git pull --ff-only
git switch my-<n>-<slug>
git rebase main            # the checks are not repeated on the branch
git switch main
git merge --ff-only my-<n>-<slug>
pnpm install --frozen-lockfile
pnpm --filter @atrium/api exec prisma generate
pnpm verify:full
git push origin main
git branch -d my-<n>-<slug>
```

- While the repo has no remote, the `pull` and `push` lines are skipped; the rest stays the same.
- `pnpm verify:full` runs once, on `main` after the fast-forward (the whole lint and every package's
  tests, which the branch's `pnpm verify` ran only for its change), always, even when the rebase
  brought no new commits: the branch's `pnpm verify` did not run all of it.
- **Several branches approved at once:** rebase and `--ff-only` them one by one, in the order the
  author gave, and run `pnpm verify:full` and the integration suite once on the resulting `main`,
  before the push, not after each. On a failure find the branch by the packages the failing test
  belongs to, or by checking out the intermediate commit and rerunning there; fix it in that branch
  (folded into its commit), and redo the rebase and the check. A single approved branch is merged as
  above. A clearly bigger task is not waited for (`ai/prompts/orchestrator.md`, "Pick a batch").
- A flaky test that is green on a rerun: rerun only the tests of the failed package, and name the
  test in the tracker comment.
- `prisma generate` comes before the checks: the merged branches may have changed the schema.
- A change to the API also runs the full integration suite on a throwaway database before the push
  (`pnpm --filter @atrium/api test:integration`), not the affected one of the branch.
- After a rebase that brings in another branch's work, check the combined result by hand too: a
  change in one branch can break an endpoint or a screen of the other.
- If the branch was pushed, delete it on the remote too (`git push origin --delete my-<n>-<slug>`).
- Remove the worktree if one was used (`git worktree remove <path>`).
- CI is not awaited after the push (its minutes are limited): the gate is the local checks on
  `main`. A red `main` is fixed right away with a follow-up commit.
- Move the task to `Done` once the checks on `main` are green, and comment with the merged commit
  SHAs, the author's decisions, what was checked and what was not.

## A Dependabot pull request

Dependabot (`.github/dependabot.yml`) opens a pull request per group of updates. There is no
automerge: the author merges it locally like any branch, with no plan and no task (decision
`dependabot-for-dependency-updates`).

```bash
git fetch origin
git switch -c deps-<name> origin/dependabot/<branch>
git rebase main
pnpm install --frozen-lockfile
pnpm --filter @atrium/api exec prisma generate
pnpm verify:full
git switch main
git merge --ff-only deps-<name>
git push origin main
git branch -d deps-<name>
```

- The rebase comes before the checks, so they run on exactly what lands on `main`.
- If the bot branch was already on top of `main`, GitHub marks the pull request merged; after a
  rebase the SHAs change, and Dependabot closes the pull request itself on its next run, once it
  sees the dependency up to date.
- A conflict in `pnpm-lock.yaml` during the rebase is not resolved by hand: comment
  `@dependabot rebase` on the pull request and fetch again.
- A change to the API dependencies also runs the integration tests on a throwaway database before
  the push.
- A major update that fails the checks is fixed on its branch before the merge, or its pull request
  is closed.
