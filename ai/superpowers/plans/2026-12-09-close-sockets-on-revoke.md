# Close sockets when the session ends

**Goal:** MY-576: a live socket stops at the moment its access ends: ban, log out everywhere,
password change, password reset by link, and the expiry of the access token. API and web in one
issue. Behavior: the spec of the same name. Builds on MY-507 (gateway) and MY-509 (web socket
client).

**Decisions:** `socket-io-with-redis-adapter` (its «later change» bullet is built here),
`auth-tokens`, `access-token-session-id`, `events-invalidate-the-cache`; a new record for the one
client path.

## Author's decisions (2026-12-09, final)

- The web part is in this issue, no separate `Веб:` issue.
- One client path for any disconnect by the server: try a token refresh; on success reconnect and
  rejoin the open rooms (then the existing refetch after a reconnect); on failure sign out to the
  login screen with the toast «Сеанс завершено». The reasons (`token-expired`, `session-revoked`)
  stay for the log and the tests; the client has no branch per reason. The tab where the person
  changed their own password stays signed in: its session is alive, so the refresh succeeds.
- `disconnectUser` is called directly by the services after the commit: no internal event bus
  (MY-574 and MY-575 do not exist yet). It reaches every instance through the Redis adapter.

## Choices made in this plan

- **Contract** (`packages/shared/src/realtime`): `SOCKET_EVENT.SESSION_ENDED` (`session:ended`),
  `SOCKET_DISCONNECT_REASON` (`token-expired`, `session-revoked`), `sessionEndedEventSchema`
  (`{ reason }`).
- **`RealtimeService.disconnectUser(userId)`**: sends `session:ended` with `session-revoked` to the
  personal room, then `disconnectSockets(true)` on that room. Both go through the adapter, so every
  instance acts. It disconnects every socket of the user, the caller's own too (password change):
  the web refresh brings the live session back.
- **Callers**, after the transaction commits: `AdminService.banUser`, `AccountService.logOutAll` and
  `changePassword`, `PasswordResetService.resetPassword`. Their modules import `RealtimeModule`.
- **Expiry:** the handshake reads `exp` of the verified token into `socket.data.expiresAt`; the
  gateway sets one `setTimeout` per socket for that moment, cleared on `disconnect`; it sends
  `session:ended` with `token-expired` and disconnects.
- **Web:** `openConnection` handles a server disconnect (`io server disconnect`) by
  `refreshAccessToken()` then `socket.connect()`; a failed refresh already clears the session, and
  the connection shows the toast and calls `onSessionEnded`, which navigates to `/login`: a route
  guard runs only on a navigation (decision `route-guards-in-the-router`). `RealtimeConnection`
  moves from `Providers` into the root route to reach the router, and `AuthLayout` gets a
  `ToastHost` so the toast shows on the login screen. The refused handshake path (`UNAUTHORIZED`,
  refresh once) uses the same function. Rooms rejoin on `connect` (`keepRoomJoined`) and the data
  refetches on `connect` after a loss: nothing new there. The event `session:ended` is not listened
  to: the reason is for the log and the tests.
- Not done: keeping the caller's sockets on a password change (a socket filter by `sid`), because a
  reconnect is cheap and the path is the one every other case uses.

## Tasks

Commits on `my-576-close-sockets-on-revoke`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract and `disconnectUser`.** The shared event, reasons and schema;
   `RealtimeService.disconnectUser`.
3. **Revoke callers.** Ban, log out everywhere, password change, password reset call it after the
   commit.
4. **Expiry.** `exp` in `socket.data`, the per-socket timer with `token-expired`.
5. **Web.** Refresh-and-reconnect on a server disconnect, the toast on a failed refresh, strings in
   both locales.
6. **Docs.** `ai/rules/security.md`, `ai/map/*`, a decision record, `README.md` (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; by hand against a throwaway API: sockets of two
users, ban, log out everywhere, password change, password reset by link (the other user's socket
stays), a short-lived token (`token-expired`); in the browser a second device logged out everywhere
and a banned user land on the login screen with the toast, the tab that changed the password stays;
desktop and 390 px, both themes.
