# MY-568: automatic purge of the task trash

The third job of the `maintenance` queue (the pattern is `ai/skills/scheduled-job.md`), the
`purgeAt` of the trash response, its caption in the trash row, and the privacy texts brought in line
with the code. Behavior is in `ai/superpowers/specs/2026-12-16-my-568-trash-purge.md`.

## Author's answers (the issue, 2026-12-16)

- Everything in the issue: the constant in `packages/shared`, the nightly `trash-purge` in the queue
  `maintenance` in batches (500), `purgeAt` in the trash response, one log line with the total, also
  run by `maintenance:run`.
- The caption «Видалиться через N днів» is in this task.
- The privacy texts (`features/privacy/content/{uk,en}`) are updated in this task, every fact
  checked against the code; the retention of the log lines is stated only as the code and docs say;
  `PRIVACY_UPDATED_AT` is 2026-12-16.
- Parallel tasks: MY-639 (API, projects area: not touched here) and MY-609 (adds a line to the
  storage section of `privacy.md`: only the lines of this task are touched there).

## Changes

- `packages/shared`: `TRASH_RETENTION_DAYS` in the tasks constants; `purgeAt: z.iso.datetime()` in
  `trashedTaskSchema`.
- `apps/api`:
  - `toTrashedTasks` fills `purgeAt` with `deletedAt` plus `TRASH_RETENTION_DAYS` days
    (`MS_PER_DAY`); the swagger doc of the list says it.
  - `tasks/purge/`: `TaskPurgeModule` (a leaf like `TaskCascadeModule`: only `PrismaService`),
    `TaskPurgeRepository` (`deleteTrashedBefore(cutoff, limit)`: finds the oldest due ids, then
    `deleteMany` on those ids with the `deletedAt` condition repeated),
    `TaskPurgeService.purgeExpired()` (cutoff from `TRASH_RETENTION_DAYS`, loops over the batches of
    `TRASH_PURGE_BATCH_SIZE = 500`, returns the total).
  - `modules/maintenance`: `MAINTENANCE_JOB.TRASH_PURGE = 'trash-purge'` (the schedule service loops
    over the list: no other change there), `MaintenanceService.purgeTrash()` with its log line,
    `runAll` and the report get `purgedTasks`, `formatMaintenanceReport` one more line, the
    processor one more `case`, `MaintenanceTasksModule` imports `TaskPurgeModule`.
- `apps/web`: the parts `trash.purgeIn` (plural) and `trash.purgeToday` in both locales, shown in
  `TrashRow`; `useTrashRow` takes the time once and returns `daysUntilPurge` from a small util that
  counts the whole days left to `purgeAt`. The `MS_PER_DAY` of the board moves to `shared/constants`
  so both features use one constant. The trash fixture and the stub get `purgeAt`.
- `apps/web` privacy: both `privacy.md` texts and `PRIVACY_UPDATED_AT`.
- Docs: `README.md` (the trash term, the jobs table, the `maintenance:run` line), the API maps, the
  playbook `ai/skills/scheduled-job.md` names the new job among its examples, the indexes of plans
  and specs.

## Tests (each seen failing first)

- Shared: `trashedTaskSchema` requires `purgeAt` as an ISO date-time; the constant is 30.
- Unit over the fake Prisma: `TaskPurgeService` (a task deleted 31 days ago goes with its subtasks,
  history and comments; one deleted 29 days ago and a live task stay; tasks of every project go;
  more than one batch: 1200 tasks in 500, 500, 200 and the total is 1200; nothing due is 0);
  `MaintenanceService` (the count and the log line, `runAll`), the processor (dispatch of
  `trash-purge`), `formatMaintenanceReport`, `toTrashedTasks` (`purgeAt` is `deletedAt` + 30 days).
- Integration on PostgreSQL: the worker runs a `trash-purge` job and deletes only the old trashed
  tasks with their subtasks; the trash list answers `purgeAt`; `maintenance:run` module run.
- Web: the row shows «Видалиться через N днів» with the plural forms, «Видалиться сьогодні» on the
  last day, and the util alone (rounding up, past terms).
- The privacy text test already compares the parts of both languages; nothing new beyond it.

## Verification

The six checks of `AGENTS.md`; by hand on my own server, Postgres (15682) and Redis (15683): the
trash list with `purgeAt`, the 401 / 400 / 404 cases, `maintenance:run` on a task aged by SQL (31
days, with a subtask) and one aged 29 days, the schedulers in Redis (three); the trash page in the
browser at desktop width and 390 px, keyboard and mouse, light and dark.

## Left out

No realtime event after a purge, no setting of the term (a constant), no purge of anything else.
