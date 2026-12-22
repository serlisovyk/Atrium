# Task watchers: the table, the endpoints, the recipients and the counts

**Goal:** MY-593. The `task_watchers` table, `PUT` and `DELETE .../watch`, the auto-watch, the
watchers as the recipients of `task_status_changed` and `task_commented`, and `isWatching` with
`watcherCount` in the task responses. The behavior is in `specs/2026-12-17-my-593-task-watchers.md`.

## Author's answers (issue, 2026-12-17)

1. A manual unwatch is remembered: the row stays with a mark; auto-watch never revives it;
   `PUT .../watch` does; both fields count only the watching rows. The mark is a nullable
   `unwatchedAt` (when they stopped) rather than a boolean: it costs the same and says when.
2. `isWatching` and `watcherCount` are in the task response schema of `packages/shared`; the
   migration is in this task.
3. The recipients of the two notification types become the watchers; losing access deletes the rows,
   as for the notifications and the saved items.
4. A guest watches only the tasks of their projects; no access is `404`.

## Design

- **Model** `TaskWatcher` (`prisma/models/task-watcher.prisma`, table `task_watchers`): `taskId` and
  `userId` (both `Cascade`), `unwatchedAt` (nullable), `createdAt`; `@@id([taskId, userId])`,
  `@@index([userId])`. The primary key serves the reads by task. The migration also **backfills**
  the creator, the assignee and the comment authors of every existing task who still have access (a
  member who is not a guest, or a guest of the project), so that the recipients do not shrink when
  the dispatch switches.
- **Sub-features** (`decision api-subfeatures-in-the-parent-folder`, the pair `links` / `linking`):
  - `tasks/watchers/`: `TaskWatchersModule`, `TaskWatchersRepository` (the owner of `taskWatcher`),
    `TaskWatchersService` (ids only, no workspace, no key: `watch`, `unwatch`, `autoWatch`,
    `findWatcherIds`, `findStates`, `deleteOfMember`, `deleteOfProjects`, `deleteOfGuest`),
    constants, types. `TasksModule` imports it, so it imports nothing of `tasks`.
  - `tasks/watchers/listeners/`: `TaskWatchersListenersModule` (imported by `AppModule`), the same
    shape as `saved/listeners/`: `TaskWatchersTaskListener` (`task.created`, `task.updated`,
    `task.moved`: the new assignee, the creator on creation), `TaskWatchersCommentListener`
    (`comment.created`), `TaskWatchersMemberListener` and `TaskWatchersGuestListener` (the
    clean-up).
  - `tasks/watching/`: `TaskWatchingController`, `TaskWatchingService`, dto, swagger, in
    `TasksModule` like `linking`. The service finds the project with
    `ProjectAccessService.findVisible` (a guest of another project is `404`), the task with
    `TasksReadService.findId` (a trashed one is `404`) and calls `TaskWatchersService`.
- **Writes without a transaction.** `watch` inserts the row if there is none (`createMany` with
  `skipDuplicates`) and then clears `unwatchedAt`; `unwatch` inserts a row already marked and then
  marks a watching one. Each step is idempotent, so a race or a repeat converges. `autoWatch` is the
  insert alone: an existing row, marked or not, is left as it is.
- **States, no N+1.** `findStates(userId, taskIds)` runs two queries whatever the number of ids: a
  `groupBy` of the watching rows by task for the counts and a `findMany` of the caller's watching
  rows; it returns a `Map` task id to `{ isWatching, watcherCount }`. `TasksReadService` calls it in
  parallel with the presenting and with `findSavedTaskIds`, once per request.
- **Responses.** `taskWithWatchSchema = taskWithSavedSchema.extend({ isWatching, watcherCount })` in
  `packages/shared`, used by `taskResponseSchema`, `tasksResponseSchema` and
  `taskDetailResponseSchema` (`taskWithSavedSchema` stays: it is still the base and other work reads
  it). `TasksReadService.markSaved` becomes `markForCaller` (the saved flag and the watch state of
  one task, in parallel); a new task is `isSaved: false` plus one `findStates` query, run after
  `task.created` so that the creator and the assignee, added by the listener the request awaits, are
  already in the count.
- **Recipients.** `NotificationsDispatchService` takes the candidates of `task_status_changed` and
  `task_commented` from `TaskWatchersService.findWatcherIds(taskId)` after the existing check of the
  task; the viewers filter and the actor exclusion are unchanged. `task_assigned` keeps the assignee
  of the job. `TASK_NOTIFICATION_SELECT` drops `assigneeId` and `creatorId` and `toParticipantIds`
  goes: nothing reads them any more. `NotificationsQueueModule` imports `TaskWatchersModule`.
- **Clean-up.** The three `deleteOf*` methods mirror `SavedService`: one `deleteMany` each by a
  relation filter on the task's project.
- **Isolation.** Every write and read carries `userId` from the token; no route takes a user id; the
  task is looked up through the caller's access to its project.
- **Fake Prisma** (`tests/support/fake-prisma`) gets a `taskWatcher` model with `unique` on
  `[taskId, userId]`, so the e2e specs that fire the events still run.
- **Web.** Not touched beyond the stubs and fixtures that build a task response, which gain the two
  fields because the shared type grew.
- **Demo seed.** No scenario: the seed creates and comments through the services, so the people of
  the story are watchers already. One count of the seed spec changes by the new rule: the commenter
  of the story task now watches it and hears about its status change, so the demo leaves six
  notifications of the story, not five (the spec says so).
- **Decision record** `task-watchers-remember-unwatch`: the mark on the row and why it is a row and
  not a delete.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the model, the migration, the watchers module and `PUT` / `DELETE .../watch`, with the
   integration spec written first: watch, repeat, unwatch, unwatch of a never watched task, watch
   again, `401`, `404` (another workspace, another project of a guest, a trashed task), `400`, a
   guest of the project.
3. `feat:` auto-watch (creator, assignee on creation, change and move, comment author) that skips
   the person who unwatched, with the integration spec first.
4. `feat:` the watchers as the recipients of the two notification types, with the dispatch unit spec
   and the notifications integration spec first.
5. `feat:` the watch rows deleted when access is lost, with the integration spec first.
6. `feat:` `isWatching` and `watcherCount` in the task responses (shared schema spec first, then the
   one-query check on a list), the stubs of the web app.
7. `docs:` the decision record, README, the API map, the model owner table, the plan and spec
   indexes.

## Verification

- The checks of `AGENTS.md`; `prisma migrate deploy`, `prisma migrate diff` empty and the API
  integration suite on a throwaway PostgreSQL (55650) and Redis (57650).
- By hand with curl on port 15650 after `pnpm demo:seed --reset`: watch and unwatch (`204`,
  repeats), the two fields in the task answers, C watches and B comments (C gets a notification),
  after the unwatch C does not, auto-watch skips an unwatched person, `401`, `404` for another
  workspace and for a guest of another project.
