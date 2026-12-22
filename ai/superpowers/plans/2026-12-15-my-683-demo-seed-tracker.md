# Demo seed: projects, sprints and tasks with a history

**Goal:** MY-683. `pnpm demo:seed` also fills «Студія «Зерно» (Демо)» with the tracker: a kanban, a
scrum project with three finished sprints, a project with its own statuses, an archived and a
deleted project, and a small project in the second workspace, all with a past (history, burndown,
velocity, time). It builds on the base of MY-577 (runner, registry, people, workspaces). Behavior:
`specs/2026-12-15-my-683-demo-seed-tracker.md`.

**Decisions:** none new. It follows `2026-12-15-demo-seed-through-services.md`: the services write
everything; the one direct write stays `DemoDatesRepository`, which only gets new narrow methods.

## Author's answers (issue, 2026-12-15)

1. The story and names are the local script's: «Студія «Зерно»», a coffee-shop site, a mobile app, a
   thesis; test data as in MY-577.
2. «Мої задачі» work per workspace: the second workspace gets a small project for the switcher, not
   for «Мої задачі».
3. Dates move into the past in one step, in one place, for demo rows only, inside
   `DemoDatesRepository`. The append-only trigger of `audit_events` is bypassed with
   `SET LOCAL session_replication_role = replica` in that repository's transaction, touching only
   the rows of demo workspaces.
4. The running timer's start time goes into the past through the same repository.
5. Everything else goes through the services; where an owner service lacks a method, a narrow method
   is added to it.

## Choices made in this plan

- **Virtual time, as in the local script.** `DemoClock` (`demo.clock.ts`): `at(day, hour, minute)`
  waits, closes the previous real-time window and opens a new one that stands for `day` days before
  today at `hour:minute` UTC. Everything the services write until the next `at` has its real time
  inside that window. A pause (150 ms) on both sides of every boundary keeps a row from landing on
  the wrong side. A virtual moment less than a minute in the past is refused.
- **One step shifts the dates.** `DemoDatesRepository.shiftWindowsToPast(workspaceIds, windows)`: in
  one transaction, with `SET LOCAL session_replication_role = replica`, one `UPDATE` per table and
  column (`created_at`, `updated_at`, `closed_at`, `edited_at`, `archived_at`) that maps a value
  inside a real window to its virtual moment plus the offset in the window. A row is touched only
  when it belongs to a demo workspace (`audit_events` and `projects` by `workspace_id`; the other
  tables through their project or task). The statements are in `demo-dates.sql.ts`, the tables and
  columns in `demo-dates.constants.ts`. Rows outside every window (the people and the workspaces)
  are not touched. The role needs a database user allowed to set `session_replication_role` (a
  superuser: the local and the throwaway database).
- **The timer.** The end of `app-project` starts it (`TaskTimerService.start`), then
  `DemoDatesRepository.shiftTimerBack(userId, minutes)` moves `started_at`; `task_timers` is not in
  the list of the shift.
- **Scenarios.** One file per project, registered in `demo.scenarios.ts` after `workspaces`:
  `web-project`, `app-project`, `study-project`, `retired-projects` (archived and deleted),
  `diploma-project`, then `past` (runs the shift). Helpers in `demo-projects.utils.ts` and
  `demo-project-settings.utils.ts` (`createDemoProject`, `addDemoTask`, `changeDemoTask`,
  `moveDemoTask`, `commentDemoTask`, `logDemoTime`, `linkDemoTasks`, sprints, statuses, archive,
  delete, the timer) wrap the services; a `DemoProject` keeps the statuses, labels, sprints and
  tasks of a project by name, so a scenario reads like the story; a task without a status starts in
  «До виконання». The story data is in `<area>.constants.ts`.
- **People.** From the registry: Olena (owner) makes projects and plans, Taras (admin) and Sofiia
  (admin), Andrii, Bohdan and Emma (members) work, Nadiia (guest) is the guest of `WEB`. In the
  second workspace Maksym (owner) and the members of the story.
- **Exports.** The barrels of `task-templates`, `tasks/time-entries` and `tasks/timer` export the
  services the seed uses; no new owner-service method is needed.
- **Registry and report.** `registry.addProject` (key, workspace, what to look at); the report
  prints a table of projects under the logins; the login notes of the people the tracker concerns
  mention it.
- **Order inside a project** is causal (created, started, closed, commented, edited), each step in a
  later window than the one it depends on; projects are independent, so their timelines overlap in
  time.
- **Story.** `WEB` «Сайт кав'ярні» (kanban, 60+ tasks: a hand-written core, a generated tail,
  subtasks, labels, templates «Баг» and «Сторінка», blocks and relates links, markdown with
  checkboxes, edited comments, a guest, long titles, deadlines in the past, today and the future,
  some tasks closed over 14 days ago); `APP` «Мобільний застосунок» (sprints on, three completed
  sprints of different velocity, an active one, a planned one, a backlog with points); `THS`
  «Дипломна робота» (Ідеї / Заплановано / Пишу / У керівника / Здано); `PROMO` (archived); `OLD`
  (deleted, seen only in the audit); `LIT` «Огляд літератури» in «Дипломна робота (Демо)».

## Commits

1. `docs:` this plan and the spec.
2. `feat:` virtual time and the date shift: `DemoClock`, the new methods of `DemoDatesRepository`
   with their SQL (test first: demo rows move, other rows stay, the audit rows move through the
   trigger, the timer moves).
3. `feat:` the tracker scenarios, helpers and story data, the barrel exports, the registry projects
   and the report (test first: counts per project, numbers and ranks, a creation event for every
   task, finished sprints in the past and their velocity, the board hides what closed over 14 days
   ago, history in order, `--reset` removes the projects, the second run changes nothing, the
   running timer).
4. `docs:` README, maps, the rule and the playbook where the pattern changed.

## Verification

The gate of `AGENTS.md`, the integration suite on throwaway Postgres and Redis
(`prisma migrate deploy` first), and by hand on port 3780 and 5780: the seed on my own database,
logins as demo people, the `WEB` board and list (pagination, filters), the `APP` backlog, velocity
and burndown, `THS`, analytics and the time report, the timer chip, desktop and 390 px, light and
dark; then `--reset`.
