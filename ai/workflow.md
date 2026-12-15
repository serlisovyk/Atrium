# Task Workflow

End-to-end sequence for taking a Linear task in this repo. `AGENTS.md` states the non-negotiable
rules; this file is the full flow.

## 1. Pick up the task

- Read the Linear issue (`MY-<n>`) in full, including its «Порядок» section, its checklists, its
  «Решения автора» section and its "blocked by" relations. Do not start a task whose blockers are not
  `Done`.
- Check `ai/decisions/` for anything the task would contradict, especially the ideas
  `ai/rules/scope.md` names as out. If it reverses a decision, say so before starting.
- If the scope is ambiguous or conflicts with a rule or decision record, ask **before** writing
  anything, and put every question in a plain chat message too, not only in a question tool: a
  restart of the session loses what only the tool showed.

## 2. Branch

- Branch off the latest `main`, named `my-<n>-<slug>` (e.g. `my-<n>-kanban-columns`): lowercase issue
  id, short English slug.
- Do not use Linear's `gitBranchName` as-is: it prepends a username and its slug is a transliteration
  of the Russian title. Write your own short English slug.
- Never commit task work directly on `main`.
- Each task works in its own `git worktree` under `.claude/worktrees/`, see "Parallel work" below.

## 3. Move the task to In Progress

Set the Linear issue state to `In Progress` when work actually starts, not when it is merely planned.

## 4. Orient

Read in this order, stopping once you have what the task needs:

1. `ai/map.md`: where things live, what is planned and what the project deliberately lacks; then the
   map of the area you touch in `ai/map/`.
2. The `ai/rules/*` of the area you touch, and the decision records of what you touch (index in
   `ai/decisions/README.md`).
3. The matching playbook in `ai/skills/`, if one exists for the pattern.

Do not explore the code from scratch when the map answers the question. `ai/superpowers/` is the
archive of past tasks: read only the plan or spec of the feature you change.

## 5. Spec + plan: one commit, before code

- **Plan**: for anything touching more than one or two files, or with more than one reasonable
  approach. Say what will change and how it will be verified; cite decision records, do not retell
  them (`ai/rules/docs.md`).
- **Spec**: when the task changes observable behavior: an endpoint (a route, a request or response
  shape, status codes, validation, error codes, access), or what a screen shows and how it reacts to
  keyboard, errors and empty data.
- Write them under `ai/superpowers/plans/` and `ai/superpowers/specs/` as `<YYYY-MM-DD>-<slug>.md`,
  reusing the branch slug so spec, plan, branch and issue pair up.
- Commit spec + plan together as a **single commit**, before any implementation commit.
- If the issue says something is to be "decided in the plan" («решить в плане»), stop after the plan
  commit and hand the plan to the author. Continue only after approval, updating the plan with the
  author's answers.
- A trivial, single-file, single-approach change does not need a plan file: use judgment, do not
  manufacture ceremony.

## 6. Implement

- Follow the plan; commit in logical units, not one giant snapshot. A change to a shared base and its
  callers is split the same way: the base first with the new API next to the old one, then the callers,
  then the removal of the old API; every commit builds and passes the tests. Inspect `git status` and
  `git diff` before each commit.
- **Test first (TDD, `ai/rules/testing/`).** Write the failing test, run it and see it fail for the
  right reason. Then the code that passes it, committed together with its test (`feat:`, `fix:`),
  then the refactor with the tests green. A bug starts with a test that reproduces it.
- Never bypass a git hook with `--no-verify`; fix what it reports. The pre-commit hook runs ESLint,
  Stylelint and Prettier on the staged files.
- Conventional Commit messages in English, without a scope (`feat:`, `fix:`, `refactor:`, `docs:`,
  `style:`, `test:`, `build:`, `ci:`, `chore:`): specific, never `update` or `changes`.
- A change to the database schema comes with its Prisma migration in the same change; a change to a
  request or a response starts in its schema in `packages/shared`.
- If reality diverges from the plan, update the plan file in the same change.

## 7. Keep docs in the same change

Only what the change made wrong, within the limits of `ai/rules/docs.md`:

- `README.md`: when what a user sees, setup, scripts, env or the structure changed.
- `ai/map.md` and `ai/map/`: the map of the area, when a package, module, folder, route, env
  variable, script or tooling file was added, removed, renamed or moved; a _planned_ mark is
  replaced by what was built.
- `ai/rules/*` or `ai/skills/*`: when the change reshaped a pattern.
- `ai/decisions/`: a new dated record when the change meets the criteria in its `README.md`.
- A doc that crosses its size limit is trimmed in this same change.

These updates go into their own `docs:` commit after the code commits of the branch: a `feat:`,
`fix:` or `refactor:` commit carries no `README.md` or `ai/` change.

## 8. Verify

- The checks in `AGENTS.md` (Verification): format check, lint, CSS lint, build, typecheck, tests.
- A change to the API: call every affected endpoint against a running server, error cases included
  ("Manual API check" in `AGENTS.md`). Green tests do not prove an endpoint works.
- A change to the web app is used in the browser: desktop width and 390 px wide, keyboard and mouse,
  the light and the dark scheme, the loading, empty and error states of what you touched. A green
  build does not prove a UI change works.
- If the built-in browser refuses `localhost`, use headless Chrome over the DevTools protocol: the
  browser check is not skipped.
- Tests are part of the change: new behavior comes with a test written before the code, and a changed
  behavior updates the test that described it.

## 9. Definition of Done gate

Walk `ai/rules/definition-of-done.md` point by point. Fix what fails before moving on.

## 10. Self-review

Read the whole `git diff main..HEAD` line by line against the rules of the areas it touches
(`ai/rules/style/`, `architecture/`, `api.md`, `security/`, `react/`, `css.md`, `testing/`):
regressions, the API contract, isolation, missing tests, accessibility, scope creep, docs drift. A
subagent does it before it reports; the orchestrator reads the diff again before the author sees the
branch. Fix what you find, or state plainly why a finding is being left alone.

A fix made on any review (the self-review, the orchestrator's or the author's) does not get a commit
of its own. It is folded into the commit that introduced the code (`--fixup` + autosquash, or the
branch is rebuilt commit by commit): the branch is not merged yet, so its history is rewritten until
it reads as if the work had been done right the first time. Only the task branch is rewritten, never
`main`. A new commit is for new work; a refactor gets one only when it is a part of the task in its
own right. A rule or doc change the review caused goes into the branch's `docs:` commit, or into one
new `docs:` commit when the branch has none.

## 11. Author approval: required stop

Nothing is merged and nothing is marked done without the author's explicit approval. Hand over the
report (step 12) and stop: silence or a neutral reply is not a yes. «Продолжай» ("carry on") is a
neutral reply, not an approval; an approval names the branch, and a yes to one branch does not cover
the next. Requested changes go back through steps 6 to 10.

## 12. Report

In Russian (it is chat, not a file):

- **what was done**: plain language, point by point, readable without opening the diff or the plan;
- branch (and worktree path, if any) and the commit list;
- verification output, which endpoints were called by hand and with what result, and what was checked
  by hand in the browser;
- self-review findings and what was done about each;
- anything deliberately left out of scope.

## 13. Merge: locally, no pull request

After approval:

```bash
git switch main
git pull --ff-only
git switch my-<n>-<slug>
git rebase main            # re-run the checks if the rebase brought in new commits
git switch main
git merge --ff-only my-<n>-<slug>
pnpm install --frozen-lockfile
pnpm format:check && pnpm lint && pnpm lint:css && pnpm build && pnpm typecheck && pnpm test
git push origin main
git branch -d my-<n>-<slug>
```

- While the repo has no remote, the `pull` and `push` lines are skipped; the rest stays the same.
- After a rebase that brings in another branch's work, check the combined result by hand too: a
  change in one branch can break an endpoint or a screen of the other.
- History stays linear: rebase onto `main`, then fast-forward. Never force-push `main`.
- If the branch was pushed, delete it on the remote too (`git push origin --delete my-<n>-<slug>`).
- Remove the worktree if one was used (`git worktree remove <path>`).
- If CI runs on `main`, wait for the pushed run to go green, polling a few minutes apart; a red `main`
  is fixed right away with a follow-up commit.
- Move the Linear issue to `Done` once the checks on `main` are green, and comment with the merged
  commit SHAs, the author's decisions, what was checked and what was not.

## Bot pull requests

Dependabot (`.github/dependabot.yml`) opens a pull request per group of updates. There is no automerge: the
author merges it locally like any branch, with no plan and no Linear issue (decision `dependabot-for-dependency-updates`).

```bash
git fetch origin
git switch -c deps-<name> origin/dependabot/<branch>
git rebase main
pnpm install --frozen-lockfile
pnpm format:check && pnpm lint && pnpm lint:css && pnpm build && pnpm typecheck && pnpm test
git switch main
git merge --ff-only deps-<name>
git push origin main
git branch -d deps-<name>
```

- The rebase comes before the checks, so they run on exactly what lands on `main`.
- If the bot branch was already on top of `main`, GitHub marks the pull request merged; after a rebase the SHAs
  change, and Dependabot closes the pull request itself on its next run, once it sees the dependency up to date.
- A conflict in `pnpm-lock.yaml` during the rebase is not resolved by hand: comment `@dependabot rebase` on the pull
  request and fetch again.
- A change to the API dependencies also runs the integration tests on a throwaway database before the push.
- A major update that fails the checks is fixed on its branch before the merge, or its pull request is closed.

## Parallel work

- One task per worktree: `git worktree add .claude/worktrees/my-<n>-<slug> -b my-<n>-<slug> main`,
  then `pnpm install` inside it. In Claude Code, enter it with `EnterWorktree` (`path`).
- Run at most three tasks at a time, and only when they touch different areas: different API
  modules, web features, packages, tooling. Two tasks that change the same module, feature, shared
  schema or database table never run together.
- The files both tasks will still touch (usually `packages/shared/src/index.ts`, the Prisma schema,
  `ai/map/` of their area, `ai/decisions/README.md`, `README.md`) are named up front, in the brief
  of each, so the branch merged second expects the conflict.
- Each task that runs a server uses its own ports and its own throwaway Postgres container ("Manual
  API check" in `AGENTS.md`), never the author's, and stops them when done.
- A batch is run by the orchestrator (`ai/prompts/orchestrator.md`).
- Subagents that implement a task, or a task of a plan, run on Sonnet 5.5 (`claude-sonnet-5-5`) unless
  the author names another model. The orchestrator, plans and the final review of a branch stay on the
  session's model.
- One issue is one branch and one worktree: the tasks of its plan are commits on that branch, never
  branches of their own. Work too large for one branch is split into more Linear issues
  (decision `small-issues-one-branch`); an issue that depends on another starts after its blocker is
  merged.
- Merge one branch at a time; every branch merged after the first rebases onto the updated `main`
  before its merge.
- Repo-wide changes (Prettier, ESLint, Stylelint or TypeScript config, CI, the root `package.json`,
  file moves or renames) run alone, never alongside other branches.
