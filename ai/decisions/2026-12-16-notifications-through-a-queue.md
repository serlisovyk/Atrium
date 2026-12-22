# Notifications are their own stage, made by a queue job and collapsed in the API

Date: 2026-12-16 · Status: accepted

## Context

What others do with my tasks and my access must reach me: a bell and a list, not a chat
(`chat-and-calls-are-ideas-availability-in-the-planner`). The events come from request handlers
(`internal-events-through-event-emitter`); working out recipients, checking access and writing rows
must not delay those requests or fail them.

## Decision

- Notifications are a backlog stage of their own: the table and reading, the creation from events,
  the web bell, then watchers, mentions and settings. A new cause is a new type and a new listener.
- A bus listener reads nothing: it takes ids and the event time from the payload and adds a job to
  the `notify` queue without awaiting it; a rejected add is logged. The job is named after the type
  and carries facts only.
- A worker in the API process (`bullmq-job-schedulers-over-nest-schedule`) turns the job into
  recipients through owner services: the author is dropped, and so is anyone who cannot open the
  project now (`notifications-deleted-on-access-loss` removes rows later).
- The job id is built from the event (type, ids, time in milliseconds, joined with `_`: BullMQ
  forbids `:`), so the queue drops a repeat and the table has no unique column. Finished jobs are
  kept only up to the default limit: this guards a retry, not a late replay.
- A task notification collapses in the API: an **unread** one of the same type and task is updated
  (time, last actor, `data.count`), a row is added only when none is unread. The counter does not
  grow with a series; there is no `groupKey` column.
- A recipient who turned the type off (`notification_preferences`: one row per disabled type, so
  «all on» is no rows) is dropped after the access check; rows that exist stay.
- After the write, the bus event `notification.created` becomes the socket event
  `notification:created` with `{ id, type }` in the user room; the web only invalidates its queries.

## Consequences

- A notification appears a moment after the request, and not at all while Redis is down: the action
  succeeds, the loss is logged.
- A retry after the rows were written can count a collapsed series twice; the socket send is the
  last, non-throwing step.

## Rejected

- Writing rows in the listener: the request waits for the lookup and fails with it.
- A `groupKey` column with a unique index: a second source of truth and a migration for what a query
  finds.
- Grouping in the web: the counter and the pages would disagree with the list.
