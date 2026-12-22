# The internal event bus is typed by the event name

Date: 2026-12-20 · Status: accepted

## Context

`EventEmitter2.emitAsync(name: string, ...values: any[])` ties no name to a payload: a wrong payload
at the send site, or a listener typed by hand with the wrong interface, compiled. The record it
replaces (`2026-12-18-every-event-through-emit-async`) fixed how an event is sent, and rejected a
wrapper service; the error suppression of a listener rested on a library default
(`suppressErrors ?? true`) that no line of ours shows.

## Decision

- Every internal event is awaited after the commit, as before: `emit` is forbidden in `apps/api/src`
  by ESLint, and so is a direct `this.eventEmitter.emitAsync`; a service calls
  `emitBusEvent(this.eventEmitter, NAME, payload)` of `common/events`, a function that calls
  `emitAsync`. The bus catches and logs a listener's error, so awaiting cannot fail a request.
- `BusEventMap` (`shared/types/bus-events.types.ts`) maps each `*_BUS_EVENT` name to its payload,
  built from `import type` of the source modules' indexes. A type import is erased: no runtime
  cycle, and `shared/` loads no module. `common/events` cannot hold it (it may not import
  `modules/*`), a module cannot (the map names every module's payload).
- A listener subscribes with `@OnBusEvent(NAME)` of `common/events`: its handler must accept the
  payload of the event, and it sets `suppressErrors: true` itself. A raw `OnEvent` import is
  forbidden by ESLint outside `common/events`.
- A send with another payload, an unknown name, or a handler with another parameter fails
  `pnpm typecheck` (`tests/unit/events.utils.spec.ts` and `on-bus-event.decorator.spec.ts`).

## Consequences

- A new event: a constant, a payload in its module, one line in `BusEventMap`; the compiler then
  guards both ends.
- Services keep injecting `EventEmitter2`, so the unit specs that mock it and the e2e specs that spy
  on `emitAsync` work unchanged.
- Rejected: a wrapper service (`TypedEventBus`) in place of the function (every spec that provides
  `EventEmitter2` would change, for the same check); a map in `common/events` (it cannot import the
  modules); payload types moved into `shared/` (the modules own their payloads); only a rule line
  for `suppressErrors` (a default nobody sees).
