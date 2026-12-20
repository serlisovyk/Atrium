# API: typed event bus

**Goal:** MY-751 with MY-753. `EventEmitter2.emitAsync(name: string, ...values: any[])` does not tie an event name to
its payload: a wrong payload, or a listener typed by hand with the wrong interface, compiles. After this task a
wrong payload at the send site, or a handler whose parameter cannot take the payload of its event, fails
`pnpm typecheck`. A listener's error is caught and logged by an explicit option, not by a library default. No spec:
the observable behavior does not change.

## Author's answers (2026-12-20, final)

- The open points (where the map lives, an own decorator) are decided here, below.
- MY-753 is done in this task: the decorator sets `suppressErrors: true`; test first: a listener that throws leaves
  the response unchanged and its error is logged.
- MY-754 is closed (done by MY-749): the test "the author and the mentioned people are watchers right after `POST`
  of a comment" is added if missing.
- Batch 19 runs with MY-777 (alias `@tests`): the imports of existing spec files stay as they are.

## Decisions of the plan

**The map** `BusEventMap` (event name → payload type) lives in `shared/types/bus-events.types.ts`, keyed by the
`*_BUS_EVENT` constants and built from `import type` of the source modules' indexes. Why there and not elsewhere:

- `common/events` may not import `modules/*` (a module of `common` knows no feature), so the map cannot be built in it.
- A module cannot own it: the map names the payloads of every module.
- `shared/` holds "code without DI: constants, types, utils" and already holds the names (`bus-events.constants.ts`);
  `shared/` never imports `common/`, and this file imports neither: only types of `modules/*`. A type import is erased
  by the compiler, so it makes no runtime cycle (`saved` → `members` → `projects` → `saved` stays closed: the names
  are not read through a module index). The rule line of `shared/` gets the one exception, as `shared/setup` has its
  own.

**Send: a function `emitBusEvent(emitter, name, payload)` in `common/events`**, not a wrapper service. Services keep
injecting `EventEmitter2`, so the unit specs that provide `{ provide: EventEmitter2, useValue: { emitAsync } }` and the
e2e specs that spy on `EventEmitter2.emitAsync` stay as they are (also what MY-777 asks: no edits of existing spec
files). It calls `emitAsync`, so the decision `every-event-through-emit-async` holds; its rejected "wrapper service"
was a layer for a one-word difference, this one adds the type check. ESLint widens `NO_SYNC_EVENT_EMIT`: neither `emit`
nor `emitAsync` on `this.eventEmitter` in `apps/api/src`, send through `emitBusEvent`.

**Subscribe: decorator `@OnBusEvent(name)` in `common/events`** over `@OnEvent`. Its handler type is
`(payload: BusEventMap[K]) => unknown`, so a parameter typed with another payload does not compile. It passes
`{ suppressErrors: true }` explicitly (MY-753): the library's default is `suppressErrors ?? true`, invisible in our code.
ESLint forbids `OnEvent` imports from `@nestjs/event-emitter` in `apps/api/src` outside `common/events`.

## Steps

1. Test first (red): `tests/unit/events.utils.spec.ts` and `on-bus-event.decorator.spec.ts`: `expectTypeOf` for the map, `emitBusEvent`
   and `@OnBusEvent` (a wrong payload, a wrong handler parameter); `OnBusEvent` sets `suppressErrors: true` in the
   metadata; a listener that throws leaves the awaited send resolved with the other listeners run and logs the error.
   Then the map, `emitBusEvent`, `OnBusEvent`. One commit.
2. Every send site (about 50, in 21 files) through `emitBusEvent`; the lint rule. The MY-754 test: the comment
   integration test checks the author and the mentioned as watchers right after the `POST`, without `poll`.
3. Every listener (about 65 handlers, 25 files) through `@OnBusEvent`; the lint rule.
4. Docs: `ai/rules/architecture/api.md` (internal events), `ai/map/api/` if it names the bus, a decision record.

## Verification

`pnpm typecheck` is the proof of the typing (the type test is a file of `tests/`, checked by it). Unit tests of the
touched services stay unchanged and green. The whole integration suite once (every send site changes) on a throwaway
Postgres and Redis. curl of one endpoint per emitting module (labels, projects, sprints, statuses, tasks, comments,
timers, time entries, templates, members, invites, workspaces, sessions, guests), errors included.
