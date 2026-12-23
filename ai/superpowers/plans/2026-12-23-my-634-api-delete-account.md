# MY-634: deletion of an account (API)

Spec: `ai/superpowers/specs/2026-12-23-my-634-api-delete-account.md`. Decisions that hold:
`audit-log-append-only-trigger`, `task-feed-resolves-ids-on-read`, `auth-tokens` (the guard still
never reads the database), `sockets-end-with-the-session`, `transactions-through-run-transaction`,
`repository-per-module-and-method-names-by-layer`, `cascade-leaf-writes-own-repository`.

## Where the use case lives

- `identity/account`: `AccountDeletionService` orchestrates: password, server admin, one
  transaction, the announcements. It calls services only.
- `workspaces/workspaces`: `WorkspacesDepartureService` (exported) takes a person out of every
  workspace: refuses on `OWNS_WORKSPACES`, deletes the workspaces of one through
  `WorkspacesRemovalService` (shared with `DELETE /workspaces/:slug`), withdraws the other
  memberships through `MembersService` (shared with leaving). `account` → `workspaces` → tracker
  leaves: nothing imports `account`, so no cycle.
- `identity/auth`: `DeletedUsersService` keeps the ids of deleted users in Redis for the lifetime of
  an access token; `AuthGuard` asks it. No database read in the guard; Redis down: fail open.

## The transaction, in order

1. Lock the user row `FOR NO KEY UPDATE` (serialises two deletions; a refresh can still finish).
2. Delete every refresh token (waits for a refresh in flight).
3. Lock the user row `FOR UPDATE`: no new row can reference the user any more.
4. Lock the memberships of the user (a transfer or a role change waits, or is seen).
5. Lock the owned workspaces `FOR UPDATE` (nobody can join), then count their other members.
6. Delete the workspaces of one; withdraw the other memberships (tasks, timers, `member_left`).
7. Release the avatar, record `account_deleted`, delete the user.

After the commit: remember the id as deleted, end the sockets, send the events of the workspaces,
queue the avatar removal.

## Every model that points to a user

| Model, column                     | Key     | What happens                                     |
| --------------------------------- | ------- | ------------------------------------------------ |
| `refreshToken.userId`             | Cascade | deleted first, by `SessionsService.closeAll`     |
| `passwordResetLink.userId`        | Cascade | cascade                                          |
| `accessToken.userId`              | Cascade | cascade                                          |
| `membership.userId`               | Cascade | withdrawn as on leave; guest rows cascade        |
| `invite.createdById`              | Cascade | cascade: their links stop working                |
| `task.creatorId`                  | SetNull | was `Restrict`: the task stays without a creator |
| `task.assigneeId`                 | SetNull | cleared first, with the history                  |
| `task.deletedById`                | SetNull | cascade                                          |
| `taskTimer.userId`                | Cascade | closed into a time entry on withdrawal           |
| `taskWatcher.userId`              | Cascade | cascade                                          |
| `notification.userId`             | Cascade | cascade                                          |
| `notification.actorId`            | SetNull | stays, without a person                          |
| `notificationPreference.userId`   | Cascade | cascade                                          |
| `savedItem.userId`                | Cascade | cascade                                          |
| `taskComment.authorId`            | none    | stays, read as no person                         |
| `taskEvent.actorId` and ids in it | none    | stays                                            |
| `timeEntry.authorId`              | none    | stays                                            |
| `taskLink.createdById`            | none    | stays                                            |
| `taskAttachment.createdById`      | none    | stays                                            |
| `file.uploadedById`               | none    | avatar released; unused uploads end in sweeps    |
| `auditEvent.actorId`, `targetId`  | none    | stays (append-only)                              |

## Races outside the service

- `SessionsService.rotate`: a token that vanished between the read and the rotation is `401`, not a
  replay that issues a successor.
- Login and the join by a link: a foreign key error means the user or the workspace is gone; answer
  the ordinary `401` / `404`.
- A write by or about the person that arrives after the lock fails on the foreign key and changes
  nothing; it is not translated.

## Commits and checks

Migration `allow_account_deletion` with the contract; the refresh fix; the refactor of leaving and
of workspace deletion; the endpoint; the refusal of old access tokens; the racing login and join;
`docs:`. Each with its test first. Checks: the migration on an empty and a filled database with the
drift check, the integration suite, the manual check with curl, `pnpm verify`.
