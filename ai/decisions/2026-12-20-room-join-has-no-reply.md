# A room join has no reply

Date: 2026-12-20 · Status: accepted

## Context

`2026-12-08-socket-io-with-redis-adapter.md` had the gateway answer `workspace:join` and
`project:join` with `{ ok: true }` or `{ ok: false }`. The web emits a join without a callback, and
Socket.IO sends no acknowledgement then, so the answer reached nobody while its type, constants and
schema lived in `packages/shared` and the API.

## Decision

- The two join handlers return nothing. A refusal is silent on the socket and never says whether the
  room exists.
- A user without access learns it elsewhere: REST answers 404 for a project they cannot see, and
  `access:revoked` reaches a tab that loses access while it works.
- The web joins on every `connect`, so a reconnect puts the tab back in its rooms.
- A test cannot wait for an acknowledgement: it reads the rooms of the socket on the server
  (`server.in(socket.id).fetchSockets()`): joined when a room appeared, refused when none did.

## Consequences

- No join response type or schema exists; a client that wants one needs a new record.
- Rejected: `emitWithAck` with a timeout in the web and a toast on `{ ok: false }`: the cases it
  would catch are already shown by REST and by `access:revoked`, and every join would wait for a
  reply or its timeout.
