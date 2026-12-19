---
name: merge
description: Merge an approved task branch into main locally, or a Dependabot pull request. Use only after the author's explicit approval of that branch.
---

# Merge into `main`

Locally, no pull request (`ai/rules/git.md`). Only after the author's explicit approval of that
branch; one branch at a time.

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
pnpm format:check && pnpm lint && pnpm lint:css && pnpm build && pnpm typecheck && pnpm test
git push origin main
git branch -d my-<n>-<slug>
```

- While the repo has no remote, the `pull` and `push` lines are skipped; the rest stays the same.
- The full chain runs once, on `main` after the fast-forward: its tree is what the branch had after
  the rebase. If the rebase brought in no new commits (the branch already sat on `main`), `main`
  equals the tree checked before the hand-over and the chain is not run again (decision
  `full-chain-once-one-review`).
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
pnpm format:check && pnpm lint && pnpm lint:css && pnpm build && pnpm typecheck && pnpm test
git switch main
git merge --ff-only deps-<name>
git push origin main
git branch -d deps-<name>
```

- The rebase comes before the checks, so they run on exactly what lands on `main`.
- If the bot branch was already on top of `main`, GitHub marks the pull request merged; after a
  rebase the SHAs change, and Dependabot closes the pull request itself on its next run, once it
  sees the dependency up to date.
- A conflict in `pnpm-lock.yaml` during the rebase is not resolved by hand: comment `@dependabot
rebase` on the pull request and fetch again.
- A change to the API dependencies also runs the integration tests on a throwaway database before
  the push.
- A major update that fails the checks is fixed on its branch before the merge, or its pull request
  is closed.
