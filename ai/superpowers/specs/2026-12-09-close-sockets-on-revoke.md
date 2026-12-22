# Sockets end with the session

Spec for MY-576: the real-time connection no longer outlives the access it was opened with. The
gateway is `2026-12-08-socket-gateway.md`, the web client `2026-12-09-web-realtime.md`. The author's
answers of 2026-12-09 are built in.

## Server

- After the transaction commits, these close every socket of the user, on every instance: a ban by
  the server admin (`POST /admin/users/:id/ban`), `POST /account/logout-all`,
  `POST /account/password` (the caller's sockets too), `POST /password-reset/:token` (the reset by
  link). Sockets of other users are untouched. A request that fails (`400`, `401`, `404`) closes
  nothing.
- Before closing, the user's personal room gets `session:ended` with
  `{ reason: "session-revoked" }`.
- Each socket remembers the expiry (`exp`) of the access token of its handshake. At that moment it
  gets `session:ended` with `{ reason: "token-expired" }` and is disconnected. The timer is one per
  socket and is cleared when the socket disconnects. The expiry is not renewed: a longer connection
  needs a new handshake.
- A closed socket can connect again only with a valid token of an open session of an account that is
  not banned (the handshake rule is unchanged).

## Web

- When the server disconnects the socket (`io server disconnect`, whatever the reason), the tab
  refreshes the access token. On success it connects again with the new token, joins the open rooms
  again and refetches the open data (the reconnect path). On failure the session ends as for any
  request: the access token is cleared, the tab goes to the login screen, and a toast says «Сеанс
  завершено» («Session ended»).
- A handshake refused as `UNAUTHORIZED` (the token expired while offline) takes the same path.
- The tab that changed its own password keeps its session: the refresh succeeds and it reconnects.
- A tab that logs out normally shows no toast (no server disconnect). A tab that logs out everywhere
  may show it, because its own sockets are closed by the same call.
- The reasons are not read by the client.

## Not in this change

Keeping the caller's sockets on a password change, an internal event bus, a reason-specific message,
renewing a token on a live socket.
