# Deadline reminders

**Behavior change (notifications, a scheduled job).** The assignee of a task gets a notification the
day before the due date and another one when the due date has passed. Decisions of the author
(2026-12-11 and 2026-12-21): no reminders for tasks without an assignee and for recurring tasks.

## Types

Two new values of `NOTIFICATION_TYPE`, in the bell and in the preferences of MY-595 like any other
type:

| Type            | Meaning                                            |
| --------------- | -------------------------------------------------- |
| `task_due_soon` | the due date of the task is tomorrow               |
| `task_overdue`  | the due date has passed and the task is not closed |

A notification has `taskId`, `projectId`, `workspaceId`, no actor and
`data: { dueDate: 'YYYY-MM-DD' }`.

## When

`deadline-reminders` runs once a day at 06:00 UTC in the `maintenance` queue. «Tomorrow» and
«passed» are counted by the UTC date: before the user's time zone exists (phase 4) a reminder can
come on the «wrong evening» for someone far from UTC. In phase 4 the job moves to the time zone of
the user.

## Who and which tasks

- The recipient is the assignee. No assignee: nobody is reminded.
- Not reminded: a task in a closed status category (`done`, `canceled`), a task in the trash, a task
  of an archived project, an assignee who can no longer see the project, an assignee who turned the
  type off (MY-595).
- `task_due_soon`: `dueDate` is tomorrow. `task_overdue`: `dueDate` is before today, at any
  distance.

## Once per due date

The task keeps the due date it was reminded about: `dueSoonRemindedFor` and `overdueRemindedFor`
(nullable dates). A task is picked only when the field is empty or differs from its due date, so a
second run adds nothing and a changed due date gives a new reminder. A task that was looked at is
marked even when nobody was notified (the assignee has the type off): it is not picked again for the
same due date. These fields are not in any response.

## Settings screen

The screen of MY-598 shows a switch for each new type, with its label and hint in `uk` and `en`. The
bell shows `Завтра термін WEB-12 …` / `The due date of WEB-12 … is tomorrow` and
`Термін WEB-12 … минув` / `The due date of WEB-12 … has passed`, each with its own icon.

## Not in this task

Reminders for recurring tasks, a reminder time per user, a reminder to someone other than the
assignee.
