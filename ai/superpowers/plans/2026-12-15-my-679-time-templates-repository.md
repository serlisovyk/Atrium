# Repositories in time entries, timers and task templates

**Goal:** MY-679, the last task of the data layer milestone. Behavior does not change, so there is
no spec: responses, error codes, the order inside every transaction and the sockets published after
commit stay as they are. `apps/api` only: `tracker/time-entries`, `tracker/task-timers`,
`tracker/task-templates`, then the check that closes the milestone.

**Decisions:** `repository-per-model-access-leaf` (the template), `model-owner-services`,
`transactions-through-run-transaction`. Playbook: `ai/skills/api-repository.md`.

## Author's answers (issue, 2026-12-15)

- The check «no `this.prisma.db` outside `*.repository.ts`» is an ESLint `no-restricted-syntax` rule
  for `apps/api/src/modules`, not only a playbook line. In flat config a later entry for the same
  rule replaces the earlier one: the global entry already holds the
  `TSIntersectionType > TSTypeLiteral` selector (MY-682), so the selectors of both live in one list.
  The intersection selector is declared once (a constant in `eslint.config.js`) and used by the
  global entry and the API entry; the `this.prisma.db` selector is added only in the API entry.
- The time sums of `TasksReadService`, `analytics` and `time-report` go through methods of
  `TimeEntriesService`. They already do (`sumByTasks`, `sumByProject`, `sumByAuthor`,
  `sumByTaskAndAuthor`, `sumByTaskAuthorDay`); the queries behind them move to the repository, the
  callers do not change.
- More than one review at a time means a stop after this commit. Size check: 25 queries in 3 files,
  one area, one review. No split.

## Choices made in this plan

- **Repositories, none exported:** `TimeEntriesRepository`, `TaskTimersRepository`,
  `TaskTemplatesRepository`, `TaskTemplateLabelsRepository` (beside the template repository, as
  `TaskLabelsRepository` sits in `labels`). Each is a provider of its owner module. No leaf here
  writes a model it does not own, so there is no new decision record.
- **Method names** say what the query means. Queries that the service reduces (`groupBy`,
  `aggregate`) return the groups, the service maps them to `TimeEntryPersonSum` and friends and
  keeps the empty-list guards.
- **Where from a util is built inside the repository from plain inputs:** the timer closing code no
  longer builds a `Prisma.TaskTimerWhereInput` in the service; the repository has one find per scope
  (`findRowsInProject`, `findRowsOfUserInWorkspace`, `findRowsOfUserInProject`), and the service
  closes the rows it gets.
- **Writes keep their shape:** a not-found error of `update` and a unique error of `create` pass
  through the repository; the service catches them (the timer one outside the transaction, as
  today). `deleteMany` writes return whether a row was deleted. The template label replace is one
  method, `replaceOfTemplate`, run inside the service transaction.
- **Types:** `NewTimeEntry`, `TimeEntryChanges`, `NewTaskTimer`, `NewTaskTemplate`,
  `TaskTemplateChanges` (Prisma unchecked inputs, as the services build them today) join the
  `*.types.ts` of their module.
- **Test setup:** a spec that builds a service from real providers next to the fake Prisma adds its
  repositories. No test of a repository.
- **The closing check:** an ESLint rule, proven with a temporary file (a `this.prisma.db` access in
  a service fails, the same in a `*.repository.ts` passes, `type A = B & { x: string }` still fails
  in `apps/api`). It lands in its own `build:` commit once the code is clean. The scope is
  `apps/api/src/modules`; `common/prisma` is the service itself, and `system.service.ts` calls
  `isDatabaseUp()`, not `db`.
- **Docs:** the rule in `ai/rules/architecture/api.md` (enforced now), the playbook, the maps, the
  index of the plans.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `TimeEntriesRepository`; `TimeEntriesService` uses it.
3. `refactor:` `TaskTimersRepository`; `TaskTimersService` uses it.
4. `refactor:` `TaskTemplatesRepository` and `TaskTemplateLabelsRepository`; `TaskTemplatesService`
   uses them.
5. `build:` the ESLint rule for `this.prisma.db` in `apps/api/src/modules`.
6. `docs:` the rule, the playbook, the maps and the index of the plans.

Every code commit builds, and the unit, e2e and integration tests pass before it.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres, and a manual call
of every touched route against a server on its own port: timer start, stop, a second timer (the
first stops, the same task again is idempotent), time entries (create, update, delete, list), the
time report and the analytics, task templates (create with labels, update, list, delete, create a
task from a template), a project archive and a member removal that stop timers; error cases included
(validation, 401, 404, a foreign workspace or project).
