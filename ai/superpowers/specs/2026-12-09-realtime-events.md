# Real-time events of projects, statuses and tasks

Spec for MY-508: the API sends an event after every saved change of a project, a status or a task,
and cuts a person's sockets out of the rooms they lost. The gateway and the rooms are
`2026-12-08-socket-gateway.md`; why Socket.IO: decision `socket-io-with-redis-adapter`. The web
client that reads these events is a later issue. The author's answers of 2026-12-09 are built in.

## Envelope

Every event payload is an object with `originId` (the tab that made the change, or `null`) next to
its data. A client that gets its own `originId` back skips the event: its REST response already
carries the change. Schemas are in `@atrium/shared` (`realtime`), one per event; names are in
`SOCKET_EVENT`.

- The tab id travels in the request header **`X-Tab-Id`**: a UUID the tab generates once per page
  load. A missing or malformed value is not an error: the event goes out with `originId: null`.
- An event is sent only after the change is committed, and never fails the request: a send that
  throws is logged and dropped. A lost or late event is the web's to repair by refetching.

## Events

Room, event, data (besides `originId`). `Task`, `Status` and `Project` are the entities the REST API
returns.

| Room      | Event                                  | Sent after                        | Data                                       |
| --------- | -------------------------------------- | --------------------------------- | ------------------------------------------ |
| workspace | `project:created`                      | `POST .../projects`               | `project`                                  |
| workspace | `project:updated`                      | `PATCH` (rename, description)     | `project`                                  |
| workspace | `project:archived`, `project:restored` | `POST .../archive`, `.../restore` | `project`                                  |
| workspace | `project:deleted`                      | `DELETE .../projects/:key`        | `projectId`                                |
| project   | `status:created`, `status:updated`     | `POST`, `PATCH` of a status       | `projectId`, `status`                      |
| project   | `status:moved`                         | `POST .../statuses/:id/move`      | `projectId`, `status`, `afterId`           |
| project   | `status:deleted`                       | `DELETE` of a status              | `projectId`, `statusId`, `moveTo`          |
| project   | `task:created`, `task:updated`         | `POST`, `PATCH` of a task         | `projectId`, `task`                        |
| project   | `task:moved`                           | `POST .../tasks/:number/move`     | `projectId`, `task`, `beforeId`, `afterId` |
| project   | `task:deleted`                         | `DELETE` of a task                | `projectId`, `taskId`, `subtaskIds`        |
| project   | `project:resync`                       | a change that touches many tasks  | `projectId`                                |
| user      | `access:revoked`                       | an access was taken away          | `workspaceId`, `projectId` or `null`       |

- Nothing is sent when nothing changed (an archive of an archived project, a delete that matched no
  row) and nothing when the request failed.
- Ranks are not in `Task` or `Status`: a client places a moved card or column by `beforeId` and
  `afterId` (the same meaning as in the move request: the neighbour above, the neighbour below; both
  `null` is last in the column; for a status only `afterId`). It does not need the ranks the server
  renumbered.
- When a change alters the `subtaskProgress` of a parent task (a subtask created, deleted, moved to
  or from a closed status, or given another parent: the old and the new one), a separate
  `task:updated` with the refreshed parent follows, in the same shape as any `task:updated`.
- `task:deleted` lists the ids of the subtasks that went with it (they are deleted with their
  parent).
- `status:deleted` carries `moveTo`, the status the tasks were moved to, or `null` when it had none.
  When tasks moved, `project:resync` follows.
- `project:resync` also follows a change of a status category (it sets or clears `closedAt` of its
  tasks) and a removal that clears the assignee of tasks (one per touched project). The client
  refetches the board.
- A project event goes to the room of its workspace, which a guest never joins: a guest does not see
  a project change live. Task and status events go to the room of their project only; no event data
  is anything a reader of that room could not read from the API.

## Access revoked

Whoever loses access has their live sockets (on every API instance) leave the rooms they lost, then
`access:revoked` goes to their personal room, so the client can leave the screen. The rooms are left
first and the notice follows; with several API instances the two travel on different Redis channels,
so a client may see the notice a moment before the last room is left.

| Change                         | Who                       | Leaves                                          | `projectId`      |
| ------------------------------ | ------------------------- | ----------------------------------------------- | ---------------- |
| a member removed, or leaving   | that user                 | the workspace room and every project room of it | `null`           |
| a member demoted to guest      | that user                 | the same (a demoted member starts with none)    | `null`           |
| a guest removed from a project | that guest                | that project's room                             | the project's id |
| a project deleted              | everyone who could see it | that project's room                             | the project's id |
| a workspace deleted            | every member              | the workspace room and every project room of it | `null`           |

A promotion, an ownership transfer and an invite join widen access and revoke nothing. A ban or a
closed session does not cut a live socket (decision `socket-io-with-redis-adapter`, still in force).

## Errors and access

No route changes its status codes, bodies or access. A request without `X-Tab-Id`, or with a
malformed one, is served as before. A foreign or missing record is still `404` and sends nothing.

## Not in this change

Events of workspaces, members, invites, guests being added, comments, the planner; cutting sockets
on a ban; the web client (patching the TanStack Query cache, refetching after a reconnect); an
outbox that survives a crash between the commit and the send.
