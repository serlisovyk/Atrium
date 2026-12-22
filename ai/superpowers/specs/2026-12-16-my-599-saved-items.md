# Saved items: tasks and projects marked for later

Spec for MY-599: a person marks a task or a project, in any of their workspaces, and gets one list
of what they marked. The API only; the star and the page in the web app come after.

## What a saved item is

One row for one person and one object: a task or a project, never both. Nothing is copied into it:
the title, the key, the number and the workspace are read when the list is read, so a renamed task
shows under its new title. A saved item is private: nobody but its owner reads or changes it.

## Endpoints

All of them are under `/api/v1`, need a token (`401` without) and touch only the saved items of the
caller.

| Route                               | Answer                                                                  |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `PUT /saved/tasks/:taskId`          | `204`; saving again is `204` too; no such task or no access is `404`    |
| `DELETE /saved/tasks/:taskId`       | `204`; removing what is not saved is `204` too                          |
| `PUT /saved/projects/:projectId`    | `204`; saving again is `204` too; no such project or no access is `404` |
| `DELETE /saved/projects/:projectId` | `204`; removing what is not saved is `204` too                          |
| `GET /saved?kind=task\|project`     | `200 { items }`, the whole list, the newest first, no cursor            |

- The task is named by its uuid, not by a project key and a number: the list and the clients that
  read `isSaved` already hold the id, and the path needs no workspace.
- A task or a project the caller cannot open is `404`, the same answer as for one that does not
  exist: a task in the trash, a project of another workspace, a project of a workspace where the
  caller is a guest of other projects only.
- `:taskId` and `:projectId` that are not uuids are `400`. `kind` is `task` or `project`; anything
  else is `400`; no `kind` lists both.
- Removing is not access-checked: it deletes the caller's own row, if there is one.
- The list matches nothing: `200` with `items: []`.

## Item

```json
{
  "id": "…",
  "kind": "task",
  "createdAt": "2026-12-16T10:00:00.000Z",
  "task": {
    "id": "…",
    "number": 12,
    "key": "WEB-12",
    "title": "Fix the login",
    "project": { "id": "…", "key": "WEB", "name": "Website" }
  },
  "workspace": { "id": "…", "slug": "team", "name": "Team" }
}
```

A project item has `kind: "project"` and `project: { id, key, name }` in place of `task`.
`createdAt` is the time of saving; the list is sorted by it, newest first. A task that is in the
trash is not listed and comes back when it is restored.

## `isSaved`

Every answer that returns a task or a project to the caller carries `isSaved`, true when the caller
saved it: the task of `GET .../tasks/:number`, `POST .../tasks`, `PATCH`, `.../move`, `.../restore`
and the task from a template, each task of `GET .../tasks`, the project of `GET`, `POST`, `PATCH`,
`.../archive`, `.../restore` of a project and of `POST .../projects/sample`, each project of
`GET .../projects`. A new task or project is `false` with no query; a single object asks for it with
one query, a list with one query for all its ids, never one per row. The task and the project that
the socket events and the search carry stay as they are: they are shared by people, and `isSaved` is
one person's.

## Losing access

A saved item the caller may no longer open is deleted at the moment of the loss (decision
`notifications-deleted-on-access-loss`), so reading never checks access:

- a member removed from a workspace, or leaving it (`member.removed`): the saved tasks and projects
  of that workspace go, the ones of other workspaces stay;
- a guest taken off a project (`project.guest-removed`): the saved project and the saved tasks of
  that project go;
- a member made a guest (`member.role-changed` with `isAccessRevoked`): the saved projects and tasks
  of the projects listed in the event go; the rest stay;
- a task deleted for good, a project, a workspace or an account deleted: the rows go with them
  (cascade).

Access that comes back does not bring them back.

## Not in this task

The star and the saved page in the web app, saving a document (phase 5 adds its own column), a limit
on the number of saved items, a socket event for a change of the list, a note or a folder of a saved
item.
