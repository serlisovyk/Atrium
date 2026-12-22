# Notifications from task and access events

Spec for MY-591: what other people do with my tasks and my access becomes a notification, and a tab
that is open hears about it. The table and the four read endpoints are in
`2026-12-16-my-590-notifications-module.md`; the web bell is MY-592.

## Types

| Type                  | Who gets it                                | Caused by                                                |
| --------------------- | ------------------------------------------ | -------------------------------------------------------- |
| `task_assigned`       | the new assignee                           | a task created with an assignee, or its assignee changed |
| `task_status_changed` | the assignee and the creator of the task   | the status of the task changed (edit or board move)      |
| `task_commented`      | the assignee and the creator of the task   | a comment is added to the task                           |
| `project_guest_added` | the guest                                  | a guest of the workspace is added to a project           |
| `invite_accepted`     | every `owner` and `admin` of the workspace | someone joins the workspace by an invite link            |

- The author of the action never gets a notification about it. A person who is both assignee and
  creator gets one, not two.
- A recipient must be able to open the object: for a task or a project, an `owner`, an `admin` or a
  `member` of the workspace, or a guest of that project. A guest never hears about a task of a
  project they are not in.
- A task in the trash, or deleted before the job runs, makes no notification. A task whose assignee
  changed twice in a row notifies both new assignees, one each (the job carries the assignee of its
  own event).
- A notification about a task carries `workspaceId`, `projectId`, `taskId`; one about a project
  `workspaceId` and `projectId`; `invite_accepted` `workspaceId` only. The actor is the person who
  did it (`invite_accepted`: the person who joined).

## Collapsing

Task notifications collapse in the API, with no column for it. When the recipient already has an
**unread** notification of the same type about the same task, no row is added: that one is updated,
its `createdAt` becomes now (it moves to the top of the list), its `actor` the last person who
acted, its `data.count` grows by one. The unread counter does not grow. A read notification is never
reused: the next event adds a new row. The other types never collapse.

## `data`

| Type                  | `data`                                                             |
| --------------------- | ------------------------------------------------------------------ |
| `task_assigned`       | `{ "count": 1 }`                                                   |
| `task_status_changed` | `{ "count": 1, "statusId": "…" }`, the status of the latest change |
| `task_commented`      | `{ "count": 1, "commentId": "…" }`, the latest comment             |
| `invite_accepted`     | `{ "role": "member" }`, the role the invite gave                   |
| `project_guest_added` | `{}`                                                               |

The web shows «3 нових коментарі» from `count`.

## Delivery

After the rows are written, the API sends `notification:created` with
`{ "id": "…", "type": "task_commented" }` to the personal room of each recipient (every open tab of
that person). A collapsed notification sends it too, with the id of the row that was updated. It
carries no `originId`: the receiver only re-reads the list and the counter. The event is declared in
`@atrium/shared` (`SOCKET_EVENT.NOTIFICATION_CREATED`, `notificationCreatedEventSchema`).

## Behind the endpoints

No route is added or changed. The existing answers carry more types and `data`; `GET /notifications`
and `unread-count` show a new notification as soon as the job has run (a moment after the request
that caused it). A failed job is tried 3 times; the same event never makes two jobs (the job id is
built from the event), so a retry of the event does not double a notification. When Redis is down
the action still succeeds and no notification is made; the failure is logged.

## Examples

- A assigns B to a task: `unread-count` of B grows by 1, B's open tab gets `notification:created`; A
  has nothing new.
- C comments on B's task, then comments again: B has one `task_commented` with `count: 2`,
  `unread-count` grew by 1.
- C comments on a task that B created and A is assigned to: A and B each get one; C gets none.
- A guest of project WEB does not hear about a comment on a task of project API,.
- A new member joins by a link: the `owner` and the `admin` get `invite_accepted`, a `member` does
  not, the one who joined does not.

## Not in this task

Watchers, mentions and per-type settings (MY-593…595), deadline reminders (MY-633), the bell in the
web app (MY-592), e-mail, a cleanup of old read notifications, the type `workspace_joined`: nothing
produces it, because nobody is added to a workspace except by their own invite; it comes back with a
migration when someone can be added without it.
