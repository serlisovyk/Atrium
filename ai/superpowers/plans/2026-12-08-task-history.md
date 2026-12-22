# Task history

**Goal:** MY-499: the `task_events` table and an event written with every change of a task.
Behavior: the spec of the same name. No endpoint reads it yet.

**Decisions:** follows `audit-log-append-only-trigger` (the actor is a plain `uuid`, the event is
written through the transaction client), `zod-schemas-in-shared-package`, `prisma-orm`,
`api-layout-after-swoosh`. New record: task history is its own table, apart from the audit log.

## Author's answers (issue, 2026-12-08)

- One event per changed field: a `PATCH` with a title and a priority writes two; one that changes
  nothing writes none.
- Indirect changes write events too, the actor being the user who did the action: the tasks moved
  when a status is deleted with `moveTo` (a status change, with its category) and the assignee
  cleared when a guest is removed from the project.
- The description: an event "description changed" without before and after.
- Creating a subtask writes an event only on the subtask, nothing on the parent.

Nothing is left to decide in the plan.

## Choices made in this plan

- **Table** `task_events`: `id` (uuid v7), `task_id` (foreign key, `ON DELETE CASCADE`), `actor_id`
  (plain `uuid`, no foreign key), `type` (a Prisma enum `TASK_EVENT_TYPE`), `before` and `after`
  (`jsonb`, nullable), `created_at`. Index `(task_id, created_at, id)` for the timeline of one task.
  Burndown will need an index by project: the issue that reads it adds it.
- **Shapes.** Every value is an object (`{ priority }`, not a bare string) so a kind can grow a
  field without a migration; the status value carries its `category` so burndown does not join
  statuses that may be gone. `created` and `description_changed` hold `null`. The union is a
  `z.discriminatedUnion('type', ...)` in `packages/shared/src/tasks`, the change part (`type`,
  `before`, `after`) apart from the row part.
- **Also the other assignee clearings.** The author names the guest removal; a member removed from
  or leaving the workspace and one demoted to guest clear the same column in the same way, so they
  write the same event (leaving one assignee change unexplained in the history would be the odd
  choice).
- **A module `task-history`** with `TaskHistoryService`, like `audit`: `record(events, client)`
  takes the transaction client and writes with `createMany`; `clearAssignee(where, actorId, client)`
  finds the tasks, clears them and records the events. The tasks, statuses, members and projects
  modules all write events and `projects` cannot import `tasks` (it would be a cycle), so the
  service lives apart.
- **Diff** is one pure function in `tasks.utils` (`toTaskChanges(before, after)`) that returns the
  changes in a fixed order; unit-tested with the many cases. The service reads the task inside the
  transaction before it updates, so the "before" is the row the update replaces.
- **Test support:** a `taskEvent` model in the fake Prisma (cascaded with its task and its project)
  and a reader of `db.taskEvents`.
- **Rollback test** is an integration test: the history write is made to fail and the task change
  must not stay (the fake Prisma restores its rows too, so e2e covers the same in the process).

## Layout

- `packages/shared/src/tasks/`: `constants` (`TASK_EVENT_TYPE`), `schemas` (`taskEventChangeSchema`,
  `taskEventSchema`), `types`.
- `apps/api/prisma/models/task-event.prisma`, the relation in `task.prisma`, one migration
  `create_task_events`.
- `apps/api/src/modules/task-history/`: module, service, types.
- Edits: `tasks` (create, update, utils), `statuses` (delete with `moveTo`), `members` and
  `projects` (guest removal): through `TaskHistoryService`.

## Tasks

Commits on `my-499-task-history`; each with its tests, the whole suite green.

1. `docs:` this spec and plan.
2. `feat:` the shared contract: the kinds and the shapes, with unit tests.
3. `feat:` the table, the migration, `TaskHistoryService`, the `created` event on create; the fake
   Prisma support; e2e and integration tests (including the rollback).
4. `feat:` one event per changed field on `PATCH`, `toTaskChanges` with its unit tests.
5. `feat:` the indirect changes: `moveTo` and the assignee clearings.
6. `docs:` the API map, the decision record and its index.

## Verification

The six checks of `AGENTS.md`; the integration tests on my own container (`atrium-pg-my-499`, host
port 15499, as 55745 is in a range Windows reserves); a manual pass on port 3745 with curl or a node
script: `WEB-1` created, status and assignee changed (three events), a `PATCH` of title and priority
(two), a repeated `PATCH` (none), a subtask (one, on itself), a status deleted with `moveTo`, a
guest removed; `400`, `401`, `403`, `404`, `422` writing nothing; then `psql` in the container reads
`task_events`.
