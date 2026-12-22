# API: room join without a response

**Goal:** MY-743. The gateway answers `workspace:join` and `project:join` with `{ ok }` (`JOINED` /
`REFUSED`, `RoomJoinResponse`), but the web emits without a callback and Socket.IO sends no
acknowledgement then: the answer reaches nobody. No spec: the web does not change and the user sees
nothing new; the contract the answer was part of is recorded in a decision.

## Author's answer (final)

Variant (b): the two handlers return nothing; `RoomJoinResponse`, `roomJoinResponseSchema`, `JOINED`
and `REFUSED` are deleted. A refusal stays silent on the socket: REST already answers 404 for a
project without access, and `access:revoked` covers losing access while working. A join on every
`connect` stays.

## Changes

1. **Tests first.** Without an answer the tests cannot wait for an acknowledgement. Nest sends none
   for a handler that returns nothing (`io-adapter` filters nil responses), so `emitWithAck` would
   time out. The integration helpers (`join` in the realtime spec and in
   `tests/support/realtime-events.ts`) emit, then read the rooms of the socket on the server
   (`server.in(socket.id).fetchSockets()`): joined means a new room appeared within `WAIT_MS`;
   refused means none appeared after `SILENCE_MS`. The unit spec of the gateway checks that the
   socket joined the room instead of a returned `{ ok: true }`. Seen red against the old code where
   it can be.
2. **API and shared.** `join` and the two handlers return `Promise<void>`; delete `JOINED`,
   `REFUSED` (`realtime.constants.ts`: only those two lines, no reordering, MY-771 reorders that
   file), `RoomJoinResponse`, `roomJoinResponseSchema` and its re-exports and spec in
   `packages/shared`.
3. **Web.** `keep-room-joined` already emits without a callback and imports none of the deleted
   types: unchanged.
4. **Docs.** A new decision record (a join has no reply; the old one is marked partly superseded on
   that point), `ai/rules/security/isolation-and-realtime.md` (a refusal line).

## Verification

- `pnpm --filter @atrium/api test`, `@atrium/shared` and `@atrium/web` tests; the integration suite
  on own Postgres and Redis with the env of CI's "Integration tests" job.
- In the browser: the tab joins on load, and after the API socket reconnects (server restart) events
  arrive again.
- `pnpm verify`.
