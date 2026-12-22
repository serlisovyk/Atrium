# A person has one timer across workspaces, and a stop makes the time entry

Date: 2026-12-11 · Status: accepted

## Context

A timer saves typing minutes by hand. It could run on several tasks at once, belong to a workspace,
or be a record of its own; and a timer that is never stopped could be cut after a number of hours or
left alone.

## Decision

- A person has at most one timer, across every workspace (`userId` is unique); starting on another
  task stops the old one first and saves it. `GET /timer` and `POST /timer/stop` are therefore not
  tied to a workspace.
- A stop is the only way a timer becomes time: it deletes the row and creates a `timeEntry` of the
  person in one transaction (`time-is-kept-per-person-by-client-day`). A timer has no entry of its
  own and no pause.
- The client sends its calendar day when it starts; the timer keeps it, because a stop may come from
  the server long after that day, and the entry is logged on it.
- There is no limit and no cut: a timer of 30 hours is an entry of 1800 minutes. The nightly job for
  forgotten timers comes with the queues.
- The server stops and saves a timer when the project is archived, the person leaves, is removed or
  becomes a guest, or a guest is removed from the project; a deleted task or project removes it with
  no entry. The owner closes those timers in the transaction of the change that causes them and
  announces the stops after the commit.
- Two starts at once by one person hit the unique index: the start is retried once, and answers
  `409` if it still conflicts.

## Consequences

- The owner `TaskTimersService` is called by projects, members, guests and tasks, and imports none
  of them.
- A deleted workspace drops its timers by the foreign keys, and open tabs learn it on the next read
  of `GET /timer`.

## Rejected

- Several timers per person: the web app would need a list and a rule for which one a stop means.
- Capping a forgotten timer at some hours: the author's decision is to keep what was measured.
