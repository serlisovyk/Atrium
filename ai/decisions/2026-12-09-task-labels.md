# Labels of a task are replaced as a whole and leave no history when a label is deleted

Date: 2026-12-09 · Status: accepted

## Context

A project has labels (name, palette colour) and a task carries a set of them. A set can be edited by
adding and removing one label at a time, or by sending the whole set.

## Decision

- `PATCH .../tasks/:number` takes `labelIds`, the complete set that replaces the old one. One
  request is one history event (`labels_changed`, `before` and `after` `{ labelIds }`) and one
  `task:updated`. The same set, in any order, writes nothing.
- Deleting a label removes it from every task with no history event: the deletion is not a change a
  person made to those tasks. The room gets `label:deleted` and, if any task held the label,
  `project:resync`.
- The feed resolves the ids to label objects at read time (decision
  `2026-12-09-task-feed-resolves-ids-on-read`); a deleted label is missing from the list.
- A label name is unique in a project ignoring case; the lower-cased copy `name_key` carries the
  unique index, because Prisma cannot express a functional index.
- Statuses and labels share one colour palette.

## Consequences

- Two people editing the same task at once: the last set wins, as for any other field.
- `labelIds` is in ascending id order (the ids are time-ordered), so the same set is the same list.
- An old event may show fewer labels than were set, because a deleted label no longer resolves.

## Rejected

- Add and remove endpoints for one label: two writes for one edit, two events, and a race between
  them.
- A history event for each task that loses a deleted label: one deletion would write many events by
  nobody.
