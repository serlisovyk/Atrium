# Architecture: the API internal events

- A service calls another service directly when it needs the answer, or when the effect must roll
  back with the change (the task history, the audit, a cascade write): inside the transaction. It
  emits an event when it only reports a fact that others may react to and needs no answer (the
  sockets, the notifications, later the planner).
- An event is a fact in the past tense, `<domain>.<action>` with a dot (`task.updated`); a socket
  event keeps its colon (`task:updated`). Its name is a `<NAME>_BUS_EVENT` constant in
  `shared/constants/bus-events.constants.ts`, its payload an interface in the source module's
  `*.types.ts`, exported through `index.ts`; never in `packages/shared`; a line of `BusEventMap` in
  `shared/types` ties them.
- The event is emitted after the commit, never inside `runTransaction`, always as
  `await emitBusEvent(this.eventEmitter, NAME, payload)` (`common/events`, awaits `emitAsync`): the
  response leaves after its listeners (the task listeners read before they send, the access events
  take the rooms away). ESLint forbids `emit` and a direct `emitAsync` in `apps/api/src`. A listener
  stays light: a heavy subscriber hands its work to a queue.
- The payload is plain data: the entity as the response gives it, the ids and counts the listener
  needs (`parentIds`, `movedSubtasks`), never a row or a client.
- A listener is a provider with `@OnBusEvent(NAME)` (`common/events`; a raw `@OnEvent` is forbidden
  by ESLint) in the consumer's `listeners/` folder (`realtime/listeners/`), one class per source
  area, a provider of the consumer's own module, which imports the owner modules it calls (no
  `*ListenersModule`). It takes what it needs from the payload or from an owner service, never from
  `this.prisma.db`. The decorator sets `suppressErrors: true`: the bus logs its error, no `try` /
  `catch`, the response is unchanged.
- Only `modules/platform/realtime` imports `RealtimeService` and `@modules/platform/realtime`
  (ESLint `no-restricted-imports`): `PlatformModule`, which imports `RealtimeModule`, is the only
  exception; a service sends a socket event, and cuts a user's sockets, by emitting an event.
