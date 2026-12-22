# The web app listens to real-time events

Spec for MY-509: the web app opens one Socket.IO connection per tab, joins the rooms of what is open
and refreshes its queries when the server pushes an event. The events and the rooms are
`2026-12-09-realtime-events.md`, the gateway `2026-12-08-socket-gateway.md`. The author's answers of
2026-12-09 are built in.

## Connection

- One connection per tab, opened after a login (or a restored session) and closed on logout. The
  handshake carries the access token from memory; a reconnect carries the token the store holds at
  that moment.
- A refused handshake (`UNAUTHORIZED`: the token expired while the tab was offline) refreshes the
  token once and connects again; when the refresh fails the session ends as it does for any request.
- The tab sends its id in the header `X-Tab-Id` on every API request: a UUID made once per page
  load.
- A dropped connection is retried by the library. After a reconnect the open data is refetched,
  because events of the gap are lost; the session query is not refetched.

## Rooms

- The workspace room while a workspace page is open, the project room while a project page (its
  board, its settings) is open. A join is repeated after every reconnect: rooms do not survive one.
- The API has no leave event: a room stays joined until the socket closes, so a tab may still get
  events of a workspace or project it left. A handler acts only on events of what is open now.

## Events

Every handler validates the payload with its schema (an invalid payload is dropped), skips an event
whose `originId` is this tab's id (its own request already refreshed the data), and **only
invalidates** queries: no manual cache patch. Open queries refetch, the others are marked stale.

| Event                                     | Invalidates                                              |
| ----------------------------------------- | -------------------------------------------------------- |
| `project:created`                         | the project list of the open workspace                   |
| `project:updated`, `archived`, `restored` | the list and everything of that project                  |
| `project:deleted`                         | the project list only (never the deleted project: `404`) |
| `status:*`, `task:*`, `project:resync`    | the statuses, tasks and board of the open project        |
| `access:revoked`, workspace               | the workspace list and the open workspace                |
| `access:revoked`, a project               | the project list; the open project is left (below)       |
| `comment:*`                               | nothing: the task feed has no screen yet                 |

- An event of another workspace or project than the open one changes nothing, except
  `access:revoked`, which also refreshes the workspace list (the switcher).

## Access revoked

- Workspace (member removed, left, demoted to guest): the open workspace is refetched. A removed
  member gets `404`, which the existing path turns into the move to `/` (or another workspace) with
  the toast «Вас більше немає в цьому просторі». A demoted member keeps the workspace and sees the
  guest view. The focus check stays as a fallback.
- Project (a guest taken off it, the project deleted) while that project is open: the tab goes to
  the project list of the workspace with the toast «Ви більше не маєте доступу до цього проєкту».
  The tab that is deleting the project itself gets no toast (its own flow goes to the list). Only
  the list is refetched, never the project: its `404` would read as a lost workspace.

## The indicator

A small pill in the header, before the «Мова» and «Тема» buttons: an icon (`WifiOff`) and «Немає
з'єднання» («No connection»).

- It appears after 3 s without a connection (dropped, or the first attempt failed) and goes at once
  on a connect. A short drop shows nothing.
- At 390 px only the icon shows; the text stays for screen readers. It is a `role="status"`, not a
  button.
- Colours are the tokens of both themes, contrast 4.5:1 for the text.

## Not in this change

Cache patching, comment events, a leave event for rooms (the API), presence, a connection retry
button.
