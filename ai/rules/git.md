# Git Rules

Branches, commits and merges. The steps of a task are in `ai/workflow.md`, the merge itself in
`ai/skills/merge.md`. Why no pull requests: decision `local-merge-without-pr`.

## Branches and worktrees

- Never commit task work directly on `main`.
- A task is one branch `my-<n>-<slug>`, off the latest `main`: the lowercase task id and a short
  English slug of your own. The tracker's generated branch name is not used: it prepends a username
  and its slug is a transliteration of the Russian title.
- Each task works in its own `git worktree` under `.claude/worktrees/`:
  `git worktree add .claude/worktrees/my-<n>-<slug> -b my-<n>-<slug> main`, then `pnpm install`
  inside it. In Claude Code, enter it with `EnterWorktree` (`path`).
- One task is one branch and one worktree: the tasks of its plan are commits on that branch, never
  branches of their own. Work too large for one branch is split into more tasks (decision
  `small-issues-one-branch`); a task that depends on another starts after its blocker is merged.

## Commits

- Conventional Commits in English, without a scope (`feat:`, `fix:`, `refactor:`, `docs:`, `style:`,
  `test:`, `build:`, `ci:`, `chore:`): specific, never `update` or `changes`.
- A subagent ends every commit message with a blank line and a `Co-Authored-By:` trailer naming the
  model it runs on, in the form `Co-Authored-By: Claude <model> <noreply@anthropic.com>`.
- Logical units, not one giant snapshot. A change to a shared base and its callers is split the same
  way: the base first with the new API next to the old one, then the callers, then the removal of
  the old API; every commit builds and passes the tests. `git status` and `git diff` are inspected
  before each commit.
- The spec and the plan are one commit, before any implementation commit.
- The test is written first, seen failing, then committed together with the code that passes it
  (`feat:`, `fix:`), never as a separate `test:` commit; the refactor follows with the tests green
  (`ai/rules/testing/`, decision `tests-commit-with-code`).
- The docs a change made wrong go into their own `docs:` commit after the code commits of the
  branch: a `feat:`, `fix:` or `refactor:` commit carries no `README.md` or `ai/` change.
- A fix made on any review (the self-review, the orchestrator's or the author's) does not get a
  commit of its own. It is folded into the commit that introduced the code (`--fixup` + autosquash,
  or the branch is rebuilt commit by commit): the branch is not merged yet, so its history is
  rewritten until it reads as if the work had been done right the first time. Only the task branch
  is rewritten, never `main`. A new commit is for new work; a refactor gets one only when it is a
  part of the task in its own right. A rule or doc change the review caused goes into the branch's
  `docs:` commit, or into one new `docs:` commit when the branch has none.
- Never bypass a git hook with `--no-verify`: the pre-commit hook runs ESLint, Stylelint and
  Prettier on the staged files; fix what it reports.

## `main`

- Merges happen locally: rebase onto `main`, then fast-forward, then `main` is pushed. No pull
  requests. History stays linear.
- Never force-push `main`.
- Nothing is merged and no task is marked `Done` without the author's explicit approval; it names
  the branch (`ai/workflow.md`, "Author approval").
