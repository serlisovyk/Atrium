# Only the decision records in force are kept

Date: 2026-12-18 · Status: accepted

## Context

A replaced record used to stay: only its `Status` line changed and its index line moved to a
Superseded group. Fourteen of them sat next to the records in force, which named them in their own
text. An agent that follows a name or scans the folder spends context on what no longer holds, and
may take a replaced point for a current one.

## Decision

- A record that a newer one replaced as a whole is deleted; git keeps its history. The newer record
  restates what stays in force, so nothing is lost.
- A record replaced only in part stays, with the status `partly superseded by <file>`, and says
  which point was replaced. It is deleted when nothing in it is in force any more.
- The records that named a deleted one drop the name ("the first design", "an earlier record").
- The index lists only records in force. The statuses are `accepted`,
  `accepted (not implemented)` and `partly superseded by <file>`.
- Plans and specs in `ai/superpowers/` are history: they are not edited, even where they name a
  deleted record.

## Consequences

- The folder and the index read as the current state; a decision's origin is `git log` of its file.
- A reversal costs more: the new record has to restate what stays; the old one is gone.
- Rejected: a Superseded group in the index, a `superseded by` status with the file left in place,
  or an archive folder (the files stay in the folder and in the agent's reading, and the records in
  force keep naming them; git already is the archive).
