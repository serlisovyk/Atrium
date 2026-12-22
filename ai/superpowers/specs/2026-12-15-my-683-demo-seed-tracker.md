# Demo seed: projects, sprints and tasks with a history

Spec for MY-683: what `pnpm demo:seed` adds to the data of MY-577. No route, body or status code
changes.

## The command

- The flags, the production refusal and the existing-demo message are as before. `--reset` also
  removes the projects (they go with their workspace). A second run without `--reset` changes
  nothing.
- Every date is in the past except the running timer and the people's own rows: the history looks
  like seven weeks of work. The shift touches only rows of the demo workspaces; every other row
  keeps its dates.
- At the end it prints a table of projects after the logins: key, workspace, what to look at.

## «Студія «Зерно» (Демо)»

- **`WEB` «Сайт кав'ярні»:** a kanban without sprints. At least 60 tasks in every status category,
  labels, the templates «Баг» and «Сторінка», tasks made from them, subtasks with progress, `blocks`
  and `relates` links, markdown descriptions with checkboxes, comments (some edited), time entries
  by several people, estimates, deadlines in the past, today and the future, long titles. Nadiia (a
  guest) is a guest of the project. Tasks closed over 14 days ago are not on the board, but are in
  the list.
- **`APP` «Мобільний застосунок»:** sprints on. Three completed sprints with different velocity
  (their end dates in the past), one active sprint whose burndown has a history, one planned sprint,
  a backlog with points, tasks moved between sprints, a task added in the middle of a sprint,
  comments and time.
- **`THS` «Дипломна робота»:** its own statuses (Ідеї, Заплановано, Пишу, У керівника, Здано), no
  «Скасовано».
- **`PROMO` «Лендінг літньої акції»:** archived, read only.
- **`OLD`:** deleted; only its creation and deletion are left in the audit log.
- Every task has a creation event; numbers `KEY-1…n` run without gaps, `rank` grows with the number.
- «Аналітика» and the time report of `WEB` and `APP` are not empty.

## «Дипломна робота (Демо)»

- **`LIT` «Огляд літератури»:** a small project with its own tasks, for the workspace switcher. «Мої
  задачі» of a person show the tasks of the workspace that is open.

## The running timer

- Olena has one running timer on a task of `APP`, started a while ago (the header chip shows the
  elapsed time).
