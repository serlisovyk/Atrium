# A failed mention lookup must not fail a saved comment

**Goal:** MY-741. `TaskCommentsService.create` and `update` write the comment, emit `CREATED` /
`UPDATED`, and only then await `announceMentions`, whose `findProjectViewerIds` query can fail. The
client gets a `500` for a comment that is saved; a retry makes a duplicate
(`ai/skills/self-review.md`, point 3: a side effect after a write must not turn a saved record into
an error). No spec: behavior on success does not change.

**Decisions:** none new; the mention events are those of MY-594.

## Author's decision (2026-12-18)

Option 1: recipients before the write. The plan below is approved as written.

## Options considered

Two ways to fix it:

1. **Recipients before the write (recommended).** The mentioned ids come from data known before the
   write: the new body and, for `update`, `prior.body`. Compute `mentionedIds` and the viewer filter
   first (`findNewMentionIds` + `findProjectViewerIds`), then write, emit `CREATED` / `UPDATED`,
   then emit `MENTIONED` with the ready `userIds`. A failed lookup means nothing was saved: the
   client gets the error, a retry is safe, no error is swallowed. Cost: one extra query before the
   write, only when the body has new mentions; a member removed between the lookup and the write may
   still be notified (same window as today).
2. **Not awaiting / catching after the write.** `announceMentions` after the write is not awaited or
   its error is caught and logged. The comment is saved and the client gets `200`, but the mentions
   are silently lost on a failure, and a swallowed error is the pattern `ai/rules` avoid.

## Plan (option 1)

- `task-comments.service.ts`: split `announceMentions` into
  `findMentionRecipients(workspaceId, projectId, body, previousBody, authorId): Promise<string[]>`
  (no side effects, before the write) and `emitMentioned(...)` (sync emit, after the events
  `CREATED` / `UPDATED`). `create` and `update` call the first before the repository write; `update`
  keeps its early return for an unchanged body and its 403/404 checks before the lookup.
- Tests first (red): `apps/api/tests/unit/...` of the comments service: `findProjectViewerIds`
  rejects, create and update with a mention reject with that error, the repository write and every
  bus emit are not called; success tests of MY-594 stay green unchanged.
- Docs: `ai/map/api/` only if the description of the flow becomes wrong.

## Verification

Checks of `AGENTS.md`; the API integration suite on a throwaway Postgres and Redis; curl on own
ports: create and edit with a mention (still `201`/`200` and a notification), 401, 404, foreign
comment 403, validation 400. The failure itself is covered by the unit test.
