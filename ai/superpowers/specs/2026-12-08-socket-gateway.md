# Socket.IO gateway

Spec for MY-507: a real-time channel next to the REST API. No event is sent yet (the events of
projects, statuses and tasks are MY-508); this issue builds the connection, the rooms and the way a
service sends to them. Why Socket.IO with a Redis adapter: decision `socket-io-with-redis-adapter`.

## Connection

- Socket.IO attaches to the API's HTTP server at the path `/api/socket.io`, in the default
  namespace.
- The client passes its access token in the handshake: `io({ path, auth: { token } })`.
- The token is checked like the HTTP guard checks it (a valid signature, not expired, with `sub` and
  `sid` claims) and then against the database: the session `sid` still exists and is not expired,
  and the account is not banned. Anything else, and a missing token, refuses the handshake the same
  way: the client gets `connect_error` with the message `UNAUTHORIZED` and
  `data: { code: 'UNAUTHORIZED' }`, never a reason.
- The server does not reconnect for the client: after a refresh the client sets `socket.auth` to the
  new token and connects again.
- A connected socket joins its personal room `user:<userId>` on its own.

## Joining a room

The client asks with an event and an acknowledgement; there is no other way into a workspace or
project room.

| Event            | Payload                 | Allowed for                                                     |
| ---------------- | ----------------------- | --------------------------------------------------------------- |
| `workspace:join` | `{ workspaceId: uuid }` | an owner, admin or member of the workspace; a guest is refused  |
| `project:join`   | `{ projectId: uuid }`   | whoever sees the project in the API: a non-guest member of its  |
|                  |                         | workspace, or a guest added to that project (archived ones too) |

The acknowledgement is `{ ok: true }` after the join and `{ ok: false }` otherwise. A malformed
payload, an unknown id, another workspace's id and a guest's refusal are the same `{ ok: false }`:
it never says whether the room exists. The access is read from the database on every join, like an
API request. A guest never joins a workspace room, because it would carry projects they do not see.

## Sending

`RealtimeService` of `modules/realtime` has `toUser(userId, event, payload)`,
`toWorkspace(workspaceId, ...)` and `toProject(projectId, ...)`. A service calls it after the change
is saved. With several API instances on one Redis, a send from any instance reaches the clients
connected to every instance.

## Health

`GET /api/v1/health` also sends `PING` to Redis. When it fails or times out the answer is `503`
`SERVICE_UNAVAILABLE` in the same envelope, with the message `Redis is unavailable`. When both the
database and Redis are down the message names the database.

## Not in this change

Any event; leaving a room; disconnecting a live socket when its user is banned or its session is
closed (a socket keeps its rooms until it disconnects, and a new join is checked again); a client in
the web app.
