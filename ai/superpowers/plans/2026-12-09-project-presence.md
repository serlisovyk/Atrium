# Who is in the project now

**Goal:** MY-514: the avatars of the others with the project open, in the header of the project
page. API gateway and web in one branch. Behavior: the spec of the same name. Builds on MY-507
(gateway) and MY-509 (web socket client).

**Decisions:** `socket-io-with-redis-adapter` (rooms, joined by event, access is the API's),
`events-invalidate-the-cache` (this event is the exception: it is not a cache invalidation, the web
keeps the list in the component state), `sockets-end-with-the-session` (disconnects reach the
presence on their own).

## Author's decisions (2026-12-09, final)

- The viewer is not shown, only the others; nobody else: no stack.
- Up to 4 avatars and «+N»; the name in a tooltip, the remaining names in the «+N» tooltip; the
  stack has an `aria-label`; initials (photos come with MY-554).
- The list is computed from the live sockets of the project room with `fetchSockets()`: no Redis
  storage, no heartbeat. On join, leave and disconnect the server sends the whole list to the room:
  `{ projectId, users: [{ id, name }] }`. Tabs of one person are one entry; it works across
  instances.
- Leaving the page removes the avatar at once; a tab that lost the network goes by the Socket.IO
  ping timeout (about 45 s): accepted.
- A reconnect must not blink an avatar: a socket disconnect is announced about 2 s later, one
  announcement per project, and the client keeps its last list while its own socket is down (the
  author's answer after review).
- Guests are in the same room: they see and are seen.

## Choices made in this plan

- **A new tab gets the list from the broadcast its own join triggers**, not from the join answer:
  the answer stays `{ ok }`, the web has one path (the event) for the first list and for every
  change, and the join test covers the joiner receiving it. Cost: the listener must exist before the
  join is answered, which holds because a hook subscribes before the server answers.
- **Leaving the page needs `project:leave`**: the API had no leave event (a tab stayed in the room
  until it disconnected). It is added for the project room only (`SOCKET_EVENT.LEAVE_PROJECT`, the
  request is the join schema). Join and leave of one socket are run one after another (a promise
  chain in `socket.data`), so a quick leave cannot overtake the access check of its join and leave
  the tab in the room.
- **Contract** (`packages/shared/src/realtime`): `SOCKET_EVENT.PROJECT_PRESENCE`
  (`project:presence`), `presenceUserSchema`, `projectPresenceEventSchema`.
- **Name:** the handshake already reads the account (`findPublicById`); its `name` goes into
  `socket.data`, and `fetchSockets()` returns that data for remote sockets too. A rename shows at
  the next join.
- **Gateway:** `broadcastPresence(projectId, excludedUserIds)` reads
  `server.in(room).fetchSockets()`, drops the excluded users, dedupes by id, sorts and emits to the
  room; a failure is logged. Called after a join and a leave, and from a `disconnecting` listener,
  for each project room of the socket, after `PRESENCE_DISCONNECT_DELAY_MS` (2000): one timer per
  project, cleared when the module is destroyed, `unref`ed. The join answer does not wait for the
  list.
- **Revocation:** `socketsLeave` reaches other instances asynchronously, so
  `RealtimeService.revoke*` broadcast the list of each affected project room with the revoked user
  ids excluded, instead of trusting the read to be after the leave.
- **Web, shared:** `useProjectPresence(projectId)` in `shared/realtime` (returns the list;
  subscribes to `project:presence` of that project; resets on a project change, keeps its list while
  the socket is down); `useProjectRoom` emits the leave on cleanup (`keepRoomJoined` takes an
  optional leave request).
- **Web, ui:** `AvatarStack` in `packages/ui` (`users`, `limit`, `label`, a tooltip below each
  avatar through the new `placement` prop of `Tooltip`, no strings of its own). **Web, feature:**
  `ProjectPresence` in `features/projects` filters out the viewer (`useSessionQuery`), formats the
  labels from both locales and sits in the project header.

## Tasks

Commits on `my-514-project-presence`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Server presence.** Contract, join/leave, `disconnecting`, revocation; integration tests (one
   person two sockets, last tab leaves, disconnect, isolation, a second instance, guest, revoke).
3. **`AvatarStack`** in `packages/ui`.
4. **Web.** `useProjectPresence`, leave on cleanup, `ProjectPresence` in the header, strings in both
   locales.
5. **Docs.** Maps, the realtime decision note, `README.md` (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; by hand against a throwaway API (two users, two
tabs of one user, join, leave, disconnect, a user without access, a second instance); in the browser
two profiles on one project: desktop and 390 px, keyboard and mouse, both themes.
