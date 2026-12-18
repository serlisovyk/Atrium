# Internal events go through `@nestjs/event-emitter`

Date: 2026-12-15 · Status: accepted; the choice of `emit` or `emitAsync` is replaced by
[2026-12-18-every-event-through-emit-async.md](2026-12-18-every-event-through-emit-async.md)

## Context

A service that changed a task or a status called `RealtimeService` itself. The planner (phase 4) and the notifications
must react to the same changes: calling them from `TasksService` would make it depend on both, and the planner needs
`TasksService` back: a module cycle and a `forwardRef`.

## Decision

- A service that changes data emits an event, a fact in the past tense named `<domain>.<action>` with a dot
  (`task.updated`); a socket event keeps its colon (`task:updated`). The names and payload types live in the source
  module (`*.constants.ts`, `*.types.ts`, exported through its `index.ts`), not in `packages/shared`: they are internal.
- The bus is `@nestjs/event-emitter`, set up once in `common/events`. It runs after the commit, never inside
  `runTransaction`, so the sockets leave in the order they left before. `emit` (synchronous) is for events whose listeners
  send at once (comments, time entries, statuses); the `task.*` events use `await emitAsync`, because their listener
  re-reads the parents and the link ends and the request must wait for that, as it did before; so do the events that
  revoke access (project, guest, member, workspace), so the sockets lose their rooms before the response.
- Listeners live with the consumer (`realtime/listeners/`). The bus catches and logs a listener error (the Nest
  `Logger`, so pino), and it never changes the response.
- A listener does not query the database: it takes what it needs from the payload (the ids of the affected parents) or
  from an owner service.
- Task history and audit stay direct calls inside the transaction: they must roll back with the change.

## Consequences

- The tracker modules no longer import `RealtimeModule`; the planner and the notifications subscribe to the same events.
- A listener of a `task.*` event delays the response by its own work. A heavy future subscriber (the planner, the
  notifications) hands its work to a queue (BullMQ) and returns, never blocks the request.
- An event lost between the commit and the listener is not replayed (there is no outbox, as before:
  `realtime-events-after-saving`).
- Rejected: `emit` for `task.*` (the parents' events reached the sockets after the response and a realtime test
  failed); a listener that opens a transaction or queries the database (it hides the cost of a write); direct calls with `forwardRef` (the cycle); an outbox table (more than a
  qualification project needs).
