# The «Мої задачі» page

Spec for MY-524: the page of a workspace that shows the caller's tasks from all the projects they
can see, grouped by the category of the status. The data is `GET .../my-tasks`
(`2026-12-11-my-tasks.md`); the task dialog is the route of `2026-12-09-task-dialog-address.md`. The
API does not change.

## The address and the entry points

- `/workspaces/<slug>/my-tasks`, open to every member of the workspace, a guest included (the API
  shows a guest only their projects). Tab title: «Мої задачі · <workspace> · Atrium».
- The sidebar of a workspace has an item «Мої задачі» (an icon, no «soon» badge) between «Огляд» and
  «Проєкти». Collapsed, its tooltip holds the name and the keys, as the other items do.
- The key `G M` (then `M` within a second) opens the page, in the group «Навігація» of the shortcut
  list, for every role, muted with the note «У просторі» outside a workspace. **`G M` used to open
  «Учасники»: that shortcut becomes `G U`**, the one letter of «Учасники» still free.

## The page

An `h1` «Мої задачі» and, under it, a section per group that has tasks, in this order:

| Group               | Categories of the status | Heading               |
| ------------------- | ------------------------ | --------------------- |
| В роботі            | `started`                | «В роботі»            |
| Не розпочаті        | `unstarted`              | «Не розпочаті»        |
| Беклог              | `backlog`                | «Беклог»              |
| Нещодавно завершені | `done`, `canceled`       | «Нещодавно завершені» |

- A group with no tasks is not shown. The heading carries the number of tasks. Inside a group the
  order is the one of the API (deadline, priority, project key and number); the page does not sort
  again.
- A row shows: the key of the task and the name of its project, the title, the status (dot and
  name), the deadline (red with «overdue» for assistive technology when it is past and the task is
  open), the priority (empty for «No priority») and the estimate (empty when none). A cell without a
  value is not drawn.
- The title is a link to `/workspaces/<slug>/projects/<KEY>/tasks/<number>`: the task dialog over
  the project's board or list, the same address a task has everywhere else. The whole row is the
  link. Closing the dialog goes back to «Мої задачі» when it was the page before, otherwise to the
  project.
- At 390 px a row is two lines: key, project and title; below, status, deadline, priority and
  estimate.

## States

- Loading: a skeleton list. Failed: the error block with «Повторити». Empty (no tasks at all): «У
  вас немає задач» with a short hint and a link «До проєктів».
- A subtask assigned to the caller is a row of its own, like any task.

## Updates

While the page is open it joins the room of every active project of the workspace the caller can
see, and a task or status event of any of them refreshes the list. A change made in this tab does
not refresh it twice (own events are skipped, as elsewhere). The rooms are left when the page
closes. A side effect of the rooms: the caller shows in the presence avatars of those projects while
on the page.
