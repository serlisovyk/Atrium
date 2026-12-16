# Chat and calls stay ideas; team availability is part of the planner phase

Date: 2026-12-16 · Status: accepted

## Context

Decision `chat-and-calls-are-ideas` made chat and calls ideas, removed phase 7 and moved project
analytics and team availability to the backlog; the design spec then kept team availability among
its ideas. With the backlog nearly done, the author sorted the remaining ideas (2026-12-16).
Availability reads the planner's blocks, so it cannot come before phase 4.

## Decision

- Chat (channels, direct messages, threads, mentions, unread counters) and calls through LiveKit stay
  ideas: not planned, not dated, in the Ideas section of the design spec, until the author takes one.
- Meetings and time (a call tied to a task or a planner block) are part of the calls idea, built
  inside it if calls are ever built; not an idea of their own.
- Team availability is part of phase 4: the owner and admins of a workspace see when its members are
  busy; it is built with the planner, not after it.
- Phase 6 is deployment and the public demo, before the defense; there is no phase 7.

## Consequences

- Phase 4 grows by the availability view; its estimate is revisited when the phase is planned.
- The sidebar has no Chat item and nothing in the product promises chat or calls.
- Rejected: availability as a backlog stage after phase 4 (it is the planner's data seen by another
  role, and the planner's access model has to account for it from the start).
