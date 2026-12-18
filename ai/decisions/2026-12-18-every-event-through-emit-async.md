# Every internal event is awaited through `emitAsync`

Date: 2026-12-18 · Status: accepted

## Context

`2026-12-15-internal-events-through-event-emitter.md` split the bus calls: `emit` for events whose listeners send at
once, `await emitAsync` for `task.*` and the events that revoke access. The split made the response order depend on the
event: a comment returned before its watchers' notifications were written, a status before its sockets were sent, and
every new event needed a judgement about which call to use.

## Decision

- Every internal event is sent with `await this.eventEmitter.emitAsync(...)` after the commit. The response leaves after
  its listeners have run.
- `emit` on `EventEmitter2` is forbidden in `apps/api/src` by ESLint (`no-restricted-syntax`).
- Nothing else changes of the earlier record: the bus catches and logs a listener error, so awaiting cannot fail a
  request; a heavy listener hands its work to a queue.

## Consequences

- One call to learn, and a test sees the effect of an event (a notification row, a socket message) as soon as the
  response arrives.
- A slow listener delays the response: it stays light, as the rule already said.
- Rejected: keeping `emit` for the light events (the rule «which call» again); a wrapper service around the bus (one more
  layer for a one-word difference).
