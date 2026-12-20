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
- Work on branch `my-{ISSUE}-<slug>` off the latest `main`, in its own worktree
  (`ai/rules/git.md`, "Branches and worktrees"). If you were given a worktree, work only inside it
  and run `pnpm install` there.

Then follow `ai/workflow.md` end to end for this task, from `In Progress` to the author-approval
gate, where you set the task to `In Review`. In particular:

- Read `AGENTS.md`, orient via `ai/map.md` and the map of the area in `ai/map/`, the rules of the
  area you touch, the decision records of what you touch (index in `ai/decisions/README.md`) and the
  matching playbook in `ai/skills/`, if there is one.
- Write spec (if behavior changes) + plan under `ai/superpowers/` and commit them together, one
  commit, before any code, with the author's answers in the plan. If something is still to be
  decided in the plan («решить в плане») and has no answer yet, stop after that commit and report the
  plan with the open questions: do not implement until the author approves.
- Implement test-first (`ai/rules/testing/`): a failing test seen red, then the code, committed
  together with its test, then the refactor; a bug starts with a test that reproduces it.
- Implement in logical commits (`ai/rules/git.md`). Every commit message ends with a blank line and
  a `Co-Authored-By:` trailer naming the model you run on, in the form
  `Co-Authored-By: Claude <model> <noreply@anthropic.com>`.
- Update docs in the same change: only what the change made wrong, within the limits of
  `ai/rules/docs.md`.
- Verify: `pnpm verify` ("Verification" in `AGENTS.md`). A change to the API is called with
  curl, error cases included, as `ai/rules/testing/manual-api-check.md` says: your own ports and
  your own throwaway Postgres container, never the author's database, `.env` or compose stack. A
  change to the web app is used in the browser at desktop width and at 390 px, with keyboard and
  mouse, in the light and the dark scheme. Stop your servers and your container when done. An API
  change also runs `pnpm --filter @atrium/api test:integration:affected` on that database.
- A long check (`pnpm verify`, the integration suite, a package's `pnpm test`) runs in the
  foreground with a long enough timeout, or in the background until its completion notice: never
  `sleep N`; wait for the completion notice, never poll the log while it runs. Write its whole
  output to a temp file outside the repo (`> "$TEMP/my-<n>-<check>.log" 2>&1`), grep it for `FAIL`
  and `×`: never `| tail`.
- Between commits check only the package you touch (`ai/workflow.md` step 6); run `pnpm verify`
  once, last, before the report (step 8).
- Walk `ai/rules/definition-of-done.md` point by point. The line-by-line review of the diff
  (`ai/workflow.md` step 10) is yours only when no orchestrator hands the branch over; in a batch
  the orchestrator reads it. A fix from any review is folded into the commit it corrects
  (`--fixup` + autosquash), never a commit of its own.

Constraints:

- Chat with the author in Russian. Spec, plan, code, and commits stay in English.
- Touch only what this task needs.
- Keep the tests green and write the ones the change needs before its code.
- Stop at the author-approval gate (workflow step 11): do not merge, do not push `main`, do not mark
  the task `Done`.
- Never use `--no-verify` (`ai/rules/git.md`).
- If the scope is ambiguous or conflicts with a rule or decision record, stop and ask in a plain
  message, the way `ai/workflow.md` step 1 says: do not guess.

Report back at the end, in Russian, in the format of `ai/rules/definition-of-done.md` ("Report").
