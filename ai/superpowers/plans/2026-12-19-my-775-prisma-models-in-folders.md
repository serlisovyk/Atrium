# Prisma models in domain folders, one field order

**Goal:** MY-775. Lay the 24 files of `apps/api/prisma/models/` out in folders by owner and give
every model the field order of `ai/rules/database.md`. Behavior does not change: no spec, no
migration. Prisma 7 reads the schema folder recursively (`prisma.config.ts`: `schema: 'prisma'`), so
a move changes no database object. Decision records: `prisma-orm` is untouched; `api-domain-groups`
is the source of the folders (MY-760 reshapes the module groups later).

## Folders (owner from `ai/map/api/models.md`)

- `identity/`: `user`, `refresh-token`, `password-reset-link`.
- `workspaces/`: `workspace`, `membership`, `invite`.
- `tracker/`: `project`, `project-guest`, `status`, `label`, `task-label`, `sprint`,
  `task-template`, `task-template-label`, `time-entry`, `task-timer`.
- `tracker/tasks/`: `task`, `task-event`, `task-comment`, `task-watcher`, `task-link`.
- Shared: `audit-event`, `notification`, `saved-item`: see item 1 below.

`git mv` keeps the history; enums stay in the file of their model.

## Open points (to decide before code)

1. **Where the shared models go.** MY-760 (groups `activity`, `platform`; `audit` undecided) and
   MY-759 are not done. Recommendation: **the root of `prisma/models/`** for all three. They belong
   to no tracker folder, two groups of MY-760 are not decided yet (`audit` is open there), and a
   folder named after a group that does not exist would be renamed again by that task. MY-760 then
   moves them with its own modules (`git mv`, no migration). Alternative: `activity/` for
   `notification` and `saved-item` now, `audit-event` in the root.
2. **`NoAction` versus `Restrict` is not free.** `tasks_status_id_fkey` is `ON DELETE NO ACTION` in
   the migration `create_tasks`; `Restrict` generates `ON DELETE RESTRICT`, so `migrate diff` would
   not be empty and a migration would be needed, which the task and the batch forbid. Options: (a)
   keep the schema as is: `Task.status` stays `NoAction`, and the rule of `database.md` says both
   are allowed (it already does); (b) `Restrict` on `Task.status` plus a one-line migration (drop
   and add the foreign key) in a separate task. Recommendation: (a) here, (b) only if the author
   wants one value; nothing else in the schema uses `NoAction`.
3. **Order of the groups, where the rule is unclear** (`database.md`: data, an optional reference,
   the dates, the relations, then indexes and `@@map`). Proposed reading, applied to every model:
   - Required foreign keys (`workspaceId`, `userId`) are data, right after `id`, as now.
   - Optional references (`assigneeId?`, `sprintId?`, `parentId?`, `deletedById?`,
     `lastWorkspaceId?`, and the optional ids of `notification` and `saved-item`) form their own
     group after the data, as scalars only; their relation fields stay in the relations group. The
     rule's «`lastWorkspaceId` beside `lastWorkspace`» is today's `user.prisma`, where the relation
     field sits next to the scalar: alternative reading, the pair together in that group (longer
     lines, a relation of `task` far from the rest). Recommendation: the pair together, as the rule
     says, `user.prisma` stays as it is.
   - Moments (`archivedAt`, `startedAt`, `closedAt`, `deletedAt`, `readAt`, `bannedAt`, `expiresAt`,
     `usedAt`, `rotatedAt`, `editedAt`, `unwatchedAt`) go to the dates group with `createdAt` /
     `updatedAt`, the nullable ones before `createdAt`. `project.archivedAt` and
     `task-timer.startedAt` move there.
   - Calendar days (`@db.Date`: `Sprint.startDate/endDate`, `Task.dueDate`, `TaskTimer.date`,
     `TimeEntry.date`) are business data, not audit moments: they stay in the data group. Is that
     the author's reading?
   - The generated `search` column (`task`, `task-comment`) is the last field of the data group, no
     separate group.
   - `user.prisma` keeps its four small groups (settings, `lastWorkspace`, `bannedAt` +
     `banReason`): `bannedAt` goes to the dates, `banReason` stays data; the accessibility flags
     stay in the data group.
4. **Blank lines:** one between groups, none inside, the stray blank line in `saved-item.prisma`
   goes.

## Author's answers (2026-12-19)

All recommendations accepted: (1) the three shared models go to the root of `prisma/models/`; (2)
`Task.status` stays `NoAction`, no migration, `migrate diff` is empty; (3) the field order is read
as in point 3, `database.md` states it.

## Changes

1. `git mv` of the files into the folders (a commit of its own: only renames, the schema is the same
   text).
2. Field order and blank lines per model (a second commit, no meaning change). Check:
   `prisma format` leaves nothing to change.
3. Docs (`docs:` commit): `ai/rules/architecture/api.md` («One model per file in
   `prisma/models/<group>/<name>.prisma`», groups named, `@db.Date` note kept),
   `ai/rules/database.md` (the group order restated with the decisions of point 3),
   `ai/skills/prisma-migration.md` (path), `ai/map/api/models.md` (the folders), one line in
   `ai/skills/self-review.md` (field order of a model).

## Verification

- `pnpm --filter @atrium/api exec prisma validate` and `generate` after each commit.
- `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma --exit-code` on a
  shadow database (a throwaway Postgres, port 15760) prints no changes; the output goes into the
  report. No new migration.
- The checks of `AGENTS.md` and `pnpm --filter @atrium/api test:integration` on throwaway containers
  (Postgres 15760, Redis 16760); the generated client is the same, so no `apps/api/src` file
  changes.
