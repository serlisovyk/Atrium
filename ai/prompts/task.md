# Task session prompt template

Fill in `{ISSUE}` and send it as the session's first message. The orchestrator
(`ai/prompts/orchestrator.md`) sends the same prompt to each subagent, with the worktree already
chosen.

---

Pick up task MY-**{ISSUE}** in the Atrium repo.

First, set up the environment:

- Fetch the task from the tracker ("Tracker" in `AGENTS.md`). Check its "blocked by" relations: if a
  blocker is not `Done`, stop and say so. Read its «Порядок» section and its «Решения автора»
  section if there is one: those answers are final.
- Work on branch `my-{ISSUE}-<slug>` off the latest `main`: lowercase task id, your own short
  English slug (do not use the tracker's generated branch name: it prepends a username and
  transliterates the Russian title).
- If you were given a worktree, work only inside it. Otherwise create one:
  `git worktree add .claude/worktrees/my-{ISSUE}-<slug> -b my-{ISSUE}-<slug> main`, enter it
  (`EnterWorktree` with that `path` in Claude Code), and run `pnpm install` there.

Then follow `ai/workflow.md` end to end for this task, from `In Progress` to the author-approval
gate. In particular:

- Read `AGENTS.md`, orient via `ai/map.md` and the map of the area in `ai/map/`, the rules of the
  area you touch, the decision records of what you touch (index in `ai/decisions/README.md`) and the
  matching playbook in `ai/skills/`, if there is one.
- Write spec (if behavior changes) + plan under `ai/superpowers/` and commit them together, one
  commit, before any code, with the author's answers in the plan. If something is still to be
  decided in the plan («решить в плане») and has no answer yet, stop after that commit and report the
  plan with the open questions: do not implement until the author approves.
- Implement test-first (`ai/rules/testing/`): a failing test seen red, then the code, committed
  together with its test, then the refactor; a bug starts with a test that reproduces it.
- Implement in logical commits (Conventional Commits without a scope, English). Every commit message
  ends with a blank line and a `Co-Authored-By:` trailer naming the model you run on, in the form
  `Co-Authored-By: Claude <model> <noreply@anthropic.com>`.
- Update docs in the same change: only what the change made wrong, within the limits of
  `ai/rules/docs.md`.
- Verify: the checks under "Verification" in `AGENTS.md`. A change to the API is called with curl,
  error cases included, as "Manual API check" in `AGENTS.md` says: your own ports and your own
  throwaway Postgres container, never the author's database, `.env` or compose stack. A change to the
  web app is used in the browser at desktop width and at 390 px, with keyboard and mouse, in the
  light and the dark scheme. Stop your servers and your container when done.
- Walk `ai/rules/definition-of-done.md` point by point, then self-review as `ai/workflow.md` step 10
  says: the whole diff, line by line, against `ai/rules/`. A fix from any review is folded into the
  commit it corrects (`--fixup` + autosquash), never a commit of its own.

Constraints:

- Chat with the author in Russian. Spec, plan, code, and commits stay in English.
- Touch only what this task needs.
- Keep the tests green and write the ones the change needs before its code.
- Stop at the author-approval gate (workflow step 11): do not merge, do not push `main`, do not mark
  the task `Done`.
- Never use `--no-verify`: the pre-commit hook runs ESLint, Stylelint and Prettier on the staged
  files; fix what it reports.
- If the scope is ambiguous or conflicts with a rule or decision record, stop and ask in a plain
  message, the way `ai/workflow.md` step 1 says: do not guess.

Report back at the end, in Russian, as in `ai/workflow.md` step 12:

- **what was done**: a short plain-language bullet list, readable without opening the diff;
- branch and worktree path;
- commit list, what each one does;
- check output, which endpoints were called by hand and with what result, and what was checked by
  hand in the browser;
- self-review findings and what was done about each;
- anything deliberately left out of scope.
