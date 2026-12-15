# The demo seed writes in virtual time and moves the dates of the demo rows in one step

Date: 2026-12-15 · Status: accepted

## Context

`demo-seed-through-services` moved only an invite into the past and left the audit log alone. The tracker story needs
seven weeks of history: task events, sprints with a velocity and a burndown, time, closed tasks the board hides, a journal
that matches. Services write «now»; there is no way to give them another time.

## Decision

Still in force from `demo-seed-through-services`: the seed writes through the services (a narrow method on the owner service
where one is missing, no raw inserts), refuses `NODE_ENV=production`, marks everything as test data, `--reset` deletes only
that, one scenario per area, Playwright keeps its own fixtures. What changes:

- A scenario works in virtual time: `DemoClock.at(day, hour)` opens a real-time window that stands for a past moment, and what
  the services write inside it is dated by the window.
- One step at the end, `DemoDatesRepository.shiftWindowsToPast`, maps every date inside a window to its past moment, for the
  rows of the demo workspaces only (the tables and columns are listed in the seed folder). It is the only direct write.
- It runs in one transaction with `SET LOCAL session_replication_role = replica`, which turns the `audit_events` trigger
  (`audit-log-append-only-trigger`) off for that transaction alone: the audit rows of demo workspaces get past dates; every
  other row of that table, and the trigger itself, stay as they are.
- The start of a running timer moves back through the same repository.

## Consequences

- The seed needs a database role allowed to set `session_replication_role` (a superuser): the local and the throwaway
  database, never production, where the seed refuses to run.
- Each window costs a pause (about 0.3 s), so a run takes tens of seconds.
- A table that gets a seed scenario adds its dates to the list of the shift in the same task.
- Rejected: backdating through each service (no signature carries a time); SQL inserts (a second code path for numbers and
  history); leaving the journal at «now» (the journal of a seven-week story would read as one afternoon).
