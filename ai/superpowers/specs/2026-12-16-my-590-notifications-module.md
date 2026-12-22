# Notifications: the table and reading

Spec for MY-590: a personal list of notifications that the API gives to its owner. Nothing creates a
notification yet (MY-591 does), and the bell in the web app comes after that.

## What a notification is

A notification is one row for one recipient: its type, who caused it (the actor), the objects it is
about (a workspace, a project, a task) and a small `data` object for what the links cannot tell (an
old and a new status, a comment id). It is unread until the recipient reads it. The objects are not
copied into the row: their names are read when the list is read, so a renamed task shows under its
new title and a trashed task or a deleted account does not break the list.

## Item

```json
{
  "id": "…",
  "type": "task_assigned",
  "createdAt": "2026-12-16T10:00:00.000Z",
  "readAt": null,
  "actor": { "id": "…", "name": "Olena" },
  "workspace": { "id": "…", "slug": "team", "name": "Team" },
  "project": { "id": "…", "key": "WEB", "name": "Website" },
  "task": { "id": "…", "number": 12, "title": "Fix the login", "projectKey": "WEB" },
  "data": {}
}
```

- `actor`, `workspace`, `project`, `task` are `null` when the notification has none, when the
  actor's account is gone, and `task` also while the task is in the trash.
- `data` is an object, `{}` by default; its shape per type is set by the task that creates that
  type.

## Endpoints

All of them are under `/api/v1`, need a token (`401` without) and touch only the notifications of
the caller.

| Route                                    | Answer                                                 |
| ---------------------------------------- | ------------------------------------------------------ |
| `GET /notifications?cursor=&unread=true` | `200 { items, nextCursor }`, newest first, 20 per page |
| `GET /notifications/unread-count`        | `200 { count }`                                        |
| `POST /notifications/:id/read`           | `204`; another person's or a missing id is `404`       |
| `POST /notifications/read-all`           | `204`; every unread notification of the caller is read |

- The page is cut by the pair `(createdAt, id)`, both descending. `cursor` is the `nextCursor` of
  the previous page (`<ISO time>_<uuid>`), `nextCursor` is `null` on the last page. A cursor that is
  not of this form is `400`.
- `unread=true` lists only the unread ones; no `unread` lists all. Any other value is `400`.
- Reading a notification that is already read is `204` and keeps the first `readAt`. `read-all` with
  nothing unread is `204`.
- `:id` that is not a uuid is `400`.
- A list that matches nothing is `200` with `items: []`.

## Losing access

A notification the recipient may no longer open is deleted at the moment of the loss, so reading and
counting never check access:

- a member removed from a workspace, or leaving it (`member.removed`): their notifications of that
  workspace are deleted, the ones of other workspaces stay;
- a guest taken off a project (`project.guest-removed`): their notifications of that project are
  deleted, the others stay;
- a member made a guest (`member.role-changed` with `isAccessRevoked`): a guest of nothing yet, they
  lose every project of the workspace, so their notifications of the projects listed in the event
  are deleted; the ones of the workspace itself (no project) stay, and so do those of other
  workspaces. A role change that loses nothing deletes nothing;
- a workspace or a project deleted for good takes its notifications with it (cascade), a deleted
  account takes its own.

## Creating (for other modules)

`NotificationsService.create(...)` takes the recipient, the type, the actor, the workspace, the
project, the task and `data`. No endpoint. A notification about a task carries its project and its
workspace too, and one about a project its workspace: the clean-up above finds a notification by
them, and the type of the input allows no other shape.

## Not in this task

Creating notifications on events (MY-591), the bell and the list in the web app, a socket event for
a new notification, auto-deleting old read notifications, a settings page of what to be notified
about, the demo seed scenario (nothing creates a notification yet: MY-591 adds it with the
creation).
