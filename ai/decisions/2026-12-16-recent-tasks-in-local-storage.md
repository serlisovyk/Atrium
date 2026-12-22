# Recent tasks in the browser storage, titles included

Date: 2026-12-16 · Status: accepted

## Context

The empty search palette lists the tasks the person opened last. The storage rule says
`localStorage` holds only what the person chose or typed, never server data of others. A task title
is server data, often written by someone else, so the list breaks that rule. The alternatives were
to store only the keys and fetch the titles, or to keep the list on the server.

## Decision

- `atrium.recent.<userId>` is a named exception to the rule: the workspace, project key, number and
  title of at most 8 tasks the person opened themselves.
- It is removed on logout with the drafts, and the privacy page lists it with the titles.
- No other server data goes into `localStorage`; a new key of the kind needs a new record.

## Consequences

- The palette lists recent tasks at once, with no request and no flicker.
- A title stays in the browser until logout, as the person saw it; a renamed or deleted task shows
  the old title until it is opened again.
- Rejected: keys only, with the titles fetched (a request per row for a list that must appear at
  once); a server-side list (a table, an endpoint and a sync for what one browser needs).
