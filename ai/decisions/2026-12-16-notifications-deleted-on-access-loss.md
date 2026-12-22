# Notifications are deleted when access is lost, not filtered when read

Date: 2026-12-16 · Status: accepted

## Context

A notification points at a workspace, a project and a task. A person who is removed from the
workspace, leaves it or is taken off a project as a guest must never be shown a notification of it,
and its title and the name of the actor are private to those who can open the project. Two ways to
keep it: check access on every read, or remove the rows when the access goes.

## Decision

- The rows are deleted at the moment of the loss. A listener in `notifications/listeners/` on the
  existing bus events `member.removed` (leaving included), `project.guest-removed` and
  `member.role-changed` that makes a member a guest deletes the person's notifications of that
  workspace, or of that project. Deleting a workspace or a project removes its rows by the cascade
  of the foreign keys.
- Reading and the unread counter are plain queries by `userId` on their indexes, with no access
  check and no join to memberships or guests.
- A notification about a task carries its project and its workspace, so that the clean-up finds it:
  the type of the input requires them.

## Consequences

- A list and a counter cost one indexed query whatever the number of workspaces and projects of the
  person.
- The clean-up runs as part of the removal, because the two events revoke access and are emitted
  with `emitAsync`. A removal that loses the event (no outbox,
  `internal-events-through-event-emitter`) leaves rows that the person could read: the same gap the
  sockets have.
- Access that comes back later does not bring the old notifications back.

## Rejected

- A filter on read (join to `membership` and `project_guest` in every list and count): a slower
  counter on every page of the app, and one more place where an access rule has to be copied.
- Both: the filter would only hide the gap of a lost event and double the rule.
