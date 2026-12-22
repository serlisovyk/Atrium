# The task feed resolves ids when it is read

Date: 2026-12-09 · Status: accepted

## Context

A task event stores ids (`statusId`, `assigneeId`) and the actor as a bare `uuid`. The web shows a
status with its name and colour and a person with their name, and a status or a member may be gone
by then.

## Decision

- The feed (`GET .../tasks/:number/feed`) turns the ids into objects at read time: a status (`id`,
  `name`, `color`, `category`) and a person (`id`, `name`), as they are now.
- A deleted status is `null`; the `category` stored in the event stays, so the feed still tells
  where the task was. A person is found by account, not by membership, so someone removed from a
  workspace is still named; `null` only when the account itself is gone.
- Nothing is copied into the event when it is written: no migration, no name or colour snapshot.
- Events and comments are merged on the server and cut by a cursor of (time, id), newest first.

## Consequences

- A renamed status or a renamed person shows under the new name in old events.
- A person carries no e-mail: guests read the feed.
- A new kind of event that holds an id gets its resolved shape in `taskFeedItemSchema` in the issue
  that adds it.

## Rejected

- Names stored in the event: they go stale on a rename, and the history table would need a migration
  and a second shape for every kind.
- Two endpoints merged in the web app: the page edges of two lists do not line up, and the cursor
  would live in the client.
