# Long checks: wait for the end, keep the whole output

**Goal:** MY-794. Docs only: an agent never guesses how long a check runs with `sleep N`, and never
cuts its output with `tail`.

## Changes (one `docs:` commit)

1. `ai/prompts/task.md`, under "Verify": a long check (the full chain, the API integration suite, a
   package's `pnpm test`) runs in the foreground with a timeout long enough for it, or in the
   background with a wait for its completion (the notification, or a loop while the process lives),
   never `sleep N`. Its whole output goes to a temporary file outside the repo
   (`> "$TEMP/my-<n>-<check>.log" 2>&1`, not committed); the agent greps it for `FAIL` and `×` and
   reads only those lines, never `| tail`.
2. `ai/prompts/orchestrator.md` step 6.2: the same for the chain on `main` after the merge.

Untouched: the order of the checks, the integration suite per affected module (a separate task).

## Verification

`pnpm docs:check`, `pnpm format:check`, then the full chain once, run by the very rule above; a grep
of `ai/`, `AGENTS.md` and `.claude/skills/` for other places that tell to wait with `sleep` or to
cut output with `tail`.
