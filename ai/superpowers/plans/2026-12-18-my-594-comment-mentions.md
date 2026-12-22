# Comment mentions: the parser, the members endpoint, the notification

**Goal:** MY-594. The mention format and its parser in `packages/shared`,
`GET .../projects/:key/members?query=`, the notification type `comment_mention`, and the mentioned
person watching the task. The behavior is in `specs/2026-12-18-my-594-comment-mentions.md`. It
builds on `2026-12-17-my-593-task-watchers.md` (watchers, the remembered unwatch) and
`2026-12-16-my-591-notifications-from-events.md` (the queue, the dispatch, the collapsing).

## Author's answers (issue, 2026-12-18)

1. The format is `@[Олена](user:<uuid>)`: readable in raw text, keyed by the id; the web app shows
   the current name.
2. The autocomplete is a new `GET /api/v1/workspaces/:slug/projects/:key/members?query=`: workspace
   members with access to the project and the guests of this project; a guest of the project may
   call it. `GET .../members` of the workspace stays untouched.
3. A mentioned person who unwatched the task still gets the mention but is **not** subscribed again,
   like their own comment in MY-593.

## Design

- **Parser** (`packages/shared/src/mentions/`): `findMentions(markdown)` returns
  `{ userId, label, start, end }` for each mention outside code; `findMentionedUserIds` is the
  unique ids; `formatMention(userId, name)` writes one. Code is masked first (fenced blocks by line,
  inline spans by matching backtick runs) so offsets stay; a mention is `@[label](user:<uuid>)` with
  a UUID and no backslash before the `@`. The ids are lower-cased. A property test checks that
  `formatMention` followed by `findMentions` gives the id back for any name.
- **Notification type.** `comment_mention` in `NOTIFICATION_TYPE` (shared) and the Prisma enum, one
  migration (`ALTER TYPE ... ADD VALUE`). It is a task notification, so the collapsing of
  `NotificationsService` already covers it; `data` is `{ commentId }` plus `count`.
- **Who is mentioned: the comments service.** `TaskCommentsService.create` and `update` keep the ids
  of the body (on edit: minus the ids of the previous body), drop the author and keep the ones in
  `WorkspaceAccessService.findProjectViewerIds` (the existing leaf read: members and the guests of
  the project). With no ids no query is made. When ids remain, it emits a new bus event
  `comment.mentioned` (`TASK_COMMENT_BUS_EVENT.MENTIONED`)
  `{ projectId, taskId, commentId, authorId, editedAt, userIds }` after `comment.created` /
  `comment.updated`. The comment events themselves do not change: the realtime listener sends their
  payload to the project room as it is.
- **Listeners of `comment.mentioned`.** `TaskWatchersCommentListener.onMentioned` calls
  `autoWatch(taskId, userIds)`: it only inserts a row that does not exist, so a remembered unwatch
  holds. `TaskCommentNotificationsListener.onMentioned` queues the job `comment_mention` (job id
  from the comment id, and the edit time on an edit, so a repeat of the event is dropped and a
  second edit is not).
- **One notification.** The job of `task_commented` gets `mentionedIds`: the ids the listener reads
  from the body of the created comment with the shared parser, unfiltered. The dispatch drops them
  from the watchers: those who may open the project get the mention, the others would have been
  dropped by the viewers filter anyway.
- **Dispatch.** `NotificationsDispatchService.notifyCommentMention(job)` goes through the existing
  `notifyAboutTask`: the task must exist and not be in the trash, the author is excluded, the
  viewers filter runs again at the time of the job (a person who lost access in between gets
  nothing). `NotificationsProcessor` routes the job.
- **Members endpoint** (`workspaces/members/project-members/`, a sub-feature of `members`: the
  `membership` model is owned there, so the read is a new method of `MembershipsRepository`):
  `ProjectMembersController` on `workspaces/:slug/projects/:key/members`, `ProjectMembersService`:
  `ProjectAccessService.findVisible` (a guest of another project is `404`, as everywhere) then
  `MembershipsRepository.findOfProject(workspaceId, projectId, query, take)`: role not `guest` or a
  guest row of the project, `name` `contains` the escaped query, insensitive, ordered by name and
  user id, at most 20. `MembersModule` imports the access leaf `ProjectAccessModule`. Shared:
  `projectMembersQuerySchema`, `projectMemberSchema` (the fields of `memberSchema` without
  `joinedAt`), `projectMembersResponseSchema`, and the max length of `query`.
- **Isolation.** The project is found through the caller's access to it; the members come from that
  workspace only. No route takes a user id. A mention of a person of another workspace never reaches
  the viewers filter's result, so no notification and no watch row is made for them.
- **Web.** Only the text of the new type: `comment_mention` in the notification texts and icons,
  `uk` and `en` strings with a plural for the collapsed count, and the spec of the text hook. No
  autocomplete, no rendering (MY-597).
- **Not touched:** the comment request and response schemas, the audit log, the search.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the mention parser in `packages/shared`, the spec and the property spec first.
3. `feat:` the members endpoint: the shared schemas (spec first), the sub-feature, the integration
   spec first (`401`, `400`, `404` for another workspace and for a guest of another project, a guest
   of the project, the search, the limit, the escaping of `%`).
4. `feat:` `comment_mention`: the enum and migration, the shared type, the comments service and the
   bus event, the listeners, the dispatch and the processor; unit specs of the dispatch and the
   listeners and the integration spec of the whole path first (a mention, a non-member, a guest of
   another project, the author, an edit with a new and an old name, mention plus watching is one,
   the remembered unwatch, a code block, a task in the trash).
5. `feat:` the text and the icon of `comment_mention` in the web app.
6. `docs:` README, the API map, the model owner table if it changes, a decision record if the review
   finds one.

## Verification

- The checks of `AGENTS.md`; `prisma migrate deploy`, `prisma migrate diff` empty and the API
  integration suite on a throwaway PostgreSQL (55594) and Redis (56594).
- By hand with curl on port 3594: the members endpoint (`200`, the search, `401`, `400`, `404` of
  another workspace and of a guest of another project, a guest of the project); a comment with a
  mention gives `unread-count` 1 and a `comment_mention` to the mentioned person only; a mention of
  a stranger gives nothing and the comment is saved; an edit with a new name; mention plus watching
  is one notification.
