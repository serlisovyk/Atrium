# Remove the demo seed from the repository

**Goal:** MY-764. `pnpm demo:seed` (`apps/api/src/scripts/demo`, 39 files, about 4 000 lines, plus
about 1 200 lines of tests) is needed once or twice for a showing, yet every module has to extend
it. The author decided (2026-12-18) to take it out of the repository. No observable API behavior
changes, so no spec.

**Decisions:** `demo-seed-moves-demo-dates-in-one-step` is replaced by a new dated record;
`notifications-through-a-queue` loses its seed paragraph.

## Author's answers (2026-12-18)

- The migration check without the seed: the data of the «sample project» button
  (`POST …/projects/sample`) plus the rows the migration itself needs, on a throwaway database.
  `ai/rules/database.md` and `ai/skills/prisma-migration.md` say so.
- The script is kept outside the repository (archive below); the memory pointer is recorded by the
  orchestrator.

## Steps

1. **Archive** (done before any deletion): the files listed in the task, with their relative paths
   under `apps/api/`, copied to
   `C:\Users\User\.claude\projects\C--Users-User-Desktop-Atrium\archive\demo-seed\` with a
   `README.md` naming the source commit (`bf843092`) and how it was run.
2. **Delete** `src/scripts/demo/`, `src/scripts/demo-seed.ts`, `tests/support/demo-app.ts`,
   `tests/integration/scripts/demo-*.spec.ts`, `tests/unit/scripts/demo-clock.spec.ts`; the
   `demo:seed` script in both `package.json`; `DEMO_PASSWORD` (`env.schema.ts` with its `demo`
   group, `.env.sample`, `DEFAULT_DEMO_PASSWORD` in the constants, `validate-env.spec.ts`).
3. **Seed-only methods**, after a grep that nothing else calls them: `UsersService` and repository
   `countByEmailSuffix` / `deleteByEmailSuffix`, `WorkspacesService` and repository
   `deleteBySlugPrefix`, `NotificationsService` and repository `deleteOfWorkspaces`,
   `NotificationsQueueService.whenIdle` with its spec; constants that become unused. The
   `@scripts/*` alias stays (`maintenance-run`, `admin-reset-link`).
4. **Docs** (own `docs:` commit): the «Demo seed» section of `ai/rules/architecture/api.md`; the
   migration line of `ai/rules/database.md` and the steps of `ai/skills/prisma-migration.md`;
   `ai/skills/demo-seed-scenario.md` and `.claude/skills/demo-seed-scenario/`;
   `ai/skills/README.md`, `ai/skills/api-endpoint.md`, `ai/skills/self-review.md`,
   `ai/rules/definition-of-done.md`; `ai/map/api/folders/*`; the root README and the API README; a
   decision record (the seed is removed, replaces the dates record) and its index entry; the note in
   `notifications-through-a-queue`.
5. **MY-706** (load-test data): the proposed new description goes into the report; the orchestrator
   edits the tracker.

## Verification

The checks of `AGENTS.md`; the API integration suite on a throwaway Postgres (port 15640) and Redis
(16640), since code and tests are deleted; `rg -i "demo:seed|DEMO_PASSWORD|scripts/demo"` finds only
`ai/superpowers/` and the decision records that name it as history.
