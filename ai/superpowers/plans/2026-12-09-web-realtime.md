# The web app: socket and cache refresh

**Goal:** MY-509: the web app connects to the gateway and refreshes the TanStack Query cache from
events. Behavior: the spec of the same name. Builds on MY-507 and MY-508 (the gateway and the
events). No change to `apps/api` or `packages/shared`.

**Decisions:** `socket-io-with-redis-adapter`, `realtime-events-after-saving`,
`tanstack-query-for-server-state`, `axios-instance-and-shared-refresh`, `shared-toast-store`; a new
record for the invalidate-only choice.

## Author's decisions (2026-12-09, final)

- Every event only invalidates the affected queries (board, task, statuses, projects, workspace
  data); no manual cache patch. A patch comes later if a refetch is noticeable.
- `comment:*` events are ignored until the task feed (MY-519).
- The indicator «Немає з'єднання» is a small pill in the header next to «Мова» and «Тема»: icon and
  text, after 3 s without a connection, gone at once on reconnect; at 390 px only the icon, the text
  for screen readers.

Nothing is left to decide in the plan.

## Choices made in this plan

- **`socket.io-client`** (`^4.8.4`, the version the API's tests use) in `apps/web`. One module-level
  socket in `shared/realtime` (`autoConnect: false`, same origin, `SOCKET_PATH`); `auth` is a
  function, so each attempt reads the token from `useAuthStore`. The dev proxy already has
  `ws: true` for `/api`.
- **Connection owner:** `RealtimeConnection` (renders nothing) in `Providers`, after `AuthProvider`;
  its hook `useRealtimeConnection` connects while a token exists and disconnects when it is cleared.
  The loss flag, the 3 s timer and the refresh-and-retry on `UNAUTHORIZED` live there. A `connect`
  after a loss refetches every query except the session.
- **State:** a small Zustand store `isOffline` (UI state, no server data); `ConnectionStatus` in
  `shared/components` reads it and the header shows it.
- **Rooms and events:** `useSocketRoom(event, payload)` joins now and after each `connect`;
  `useSocketEvents(subscriptions, handler)` validates by schema and drops invalid payloads and own
  echoes (`originId` equals the tab id). Feature hooks use them: `useWorkspaceRealtime` (workspaces,
  in `WorkspaceLayer`) and `useProjectRealtime` (projects, in a new `ProjectLayer` for the
  `projects/$key` route).
- **Tab id:** `TAB_ID` in `shared/api`, made from `crypto.getRandomValues` (`randomUUID` is missing
  on a plain `http` address, which a phone on the LAN uses), sent as `TAB_ID_HEADER` through
  `API_CONFIG`.
- **Revoked:** invalidate the open workspace; the existing path (`useLeaveLostWorkspace`) leaves on
  `404`. A project revoke navigates to the project list with a new toast `projects.lost`, except in
  the tab that is deleting that project (the mutation has a key, `API_QUERY_KEYS.DELETE_PROJECT`,
  and the handler checks it). A deleted or revoked project never has its own queries refetched: that
  `404` would be read as a lost workspace.
- **Tests:** `vitest.setup.ts` mocks `socket.io-client` with a fake socket
  (`shared/testing/fake-socket`) so no test opens a connection; a spec drives it (`connect`,
  `disconnect`, `serverEmit`).

## Tasks

Commits on `my-509-web-realtime`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Tab id.** `TAB_ID`, its header on every request.
3. **Connection.** The dependency, the fake socket, the socket, the store, `useRealtimeConnection`
   (connect, token, logout, offline timer, refresh on `UNAUTHORIZED`, refetch after a reconnect),
   `RealtimeConnection`.
4. **Indicator.** `ConnectionStatus` in the header, strings in both locales.
5. **Workspace and project events.** `useSocketRoom`, `useSocketEvents`, the two feature hooks,
   `ProjectLayer`, the revoke paths, the strings.
6. **Docs.** `ai/map/web.md`, `ai/rules/react.md`, `README.md`, a decision record (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; then by hand against a throwaway API: two tabs as
two users on one board (a move shows at once, an own move is not doubled), a removed member leaves
with the toast, the API stopped and started (indicator, refetch), at desktop and 390 px, with
keyboard and mouse, in both themes.
