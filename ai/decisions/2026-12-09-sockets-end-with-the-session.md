# Sockets end with the session, and the web renews through a refresh

Date: 2026-12-09 · Status: accepted

## Context

The handshake checks the access token once (decision `socket-io-with-redis-adapter`), so a live
socket kept receiving events after a ban, after the sessions were closed and after its token
expired. The client needs one answer to a server that closes its socket.

## Decision

- A ban, log out everywhere, a password change and a password reset by link call
  `RealtimeService.disconnectUser` after their transaction commits. It sends `session:ended`
  (`reason: session-revoked`) to the personal room, then disconnects its sockets through the
  adapter, so every API instance acts. The services call it directly: no internal event bus.
- Each socket remembers the `exp` of its token and a timer ends it then with `token-expired`.
- A password change disconnects the sockets of the caller too, not only the others: one rule for
  every case, and the caller's session is alive, so its refresh succeeds and it reconnects.
- The web client never reads the reason. A server disconnect (`io server disconnect`) refreshes the
  access token: success connects again (rooms rejoin, open data refetches); failure signs the tab
  out to `/login` with the toast «Сеанс завершено». The reasons exist for the log and the tests.

## Consequences

- A token that lapses on an open board costs a silent reconnect and a refetch every 15 minutes.
- A tab that logs out everywhere may show the toast too: its own sockets are closed by the same
  call.
- Rejected: a branch per reason on the client (the refresh already tells the two apart); keeping the
  caller's sockets on a password change by filtering on the session id (more code for a reconnect
  that is cheap); an event bus for this alone.
