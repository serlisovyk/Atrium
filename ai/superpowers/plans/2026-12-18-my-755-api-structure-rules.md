# Rules for the structure of an API module

**Goal:** MY-755. The review of 2026-12-18 found repeating remarks the rules lack or allow. The
rules go first so the code of the stage is brought to them. Docs only: no code, no spec. Point 5 of
the task (marking what ESLint checks) moves to MY-756 by the author's decision.

**Decisions of the author (2026-12-18):** everything in the task is decided as written.

## Steps

1. `ai/rules/architecture/api-modules.md` (new, so `api.md` stays under its limit): the files of a
   module, the repository per module and its name, method names by layer, the inline `select`.
   `api.md` keeps the layers and points there; raw SQL, one-line too, goes to `*.sql.ts`; `@db.Date`
   for a calendar day.
2. `ai/rules/style/`: constants group order, utils split and mappers, shared swagger constants
   (`files-and-names`); loops and `else` (`general`); the `@scripts/*` alias
   (`imports-and-exports`).
3. Decision `2026-12-18-repository-per-module-and-method-names-by-layer`, index, the old record
   marked partly superseded with a link.
4. Skills: `api-repository` and `api-endpoint` take the new names; `self-review` gets a line per
   rule.
5. Checks: `pnpm format:check`, `pnpm lint`, `pnpm docs:check`; self-review of the diff.

Every name cited in a rule was checked against the code (`AuditEventsRepository`, `markRotated`,
`@scripts/*`, `Sprint.startDate`, `TaskTimer.date`, `ProjectsService.lock`).
