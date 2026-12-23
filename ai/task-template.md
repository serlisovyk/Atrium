# Task template (Atrium)

Every task for this repo follows the structure below, whatever tracker or tool holds it. **The task
itself is written in Russian**: the title, the section headings exactly as shown, the body, and the
checklist lines. This file explains each section in English. Where the tracker keeps the tasks and
how it is set up is in "Tracker" in `AGENTS.md`.

Drop empty or irrelevant sections: no placeholders. Sections marked _(optional)_ are added only when
there is something to say.

Task size: one task is one focused change that one branch delivers and the author reviews in one
sitting: one API module's endpoints, one screen, one set of `packages/ui` components, one process
change. Larger work becomes several tasks; no parent tasks with sub-tasks, no slice tasks split into
branches (decision `small-issues-one-branch`).

Task metadata: the project, the stage it belongs to (a stage ends shown and is numbered in the order
of work; the stages of a later phase are added when that phase is planned), the status of work not
yet started, the area (`Frontend` / `Backend`) and the type (`Feature` / `Improvement` / `Bug` /
`Infra` / `AI` / `UI`, and `Auth` for auth work). Mark a task as "blocks" or "blocked by" another
only for a real technical dependency; otherwise it is "related".

The title starts with its area: `API:`, `Веб:`, `UI:`, `Бэкап:`, `Playwright:` or `Процесс:`, then
stays short; specifics go into the body. An API task names the module or the endpoints; a web task
names the feature or the screen.

---

## Порядок _(optional)_

Three lines, each only when it applies:

- the tasks this one comes after and why;
- «Параллельно с…»: the tasks that touch other files and can run alongside it; the orchestrator
  builds a batch from this line;
- the tasks that build on it.

Tasks are named by their id (`MY-<n>`, see "Tracker" in `AGENTS.md`).

## Зачем

The problem or gap today and what should change. One or two paragraphs, grounded in the code
(module, feature, table, current behavior): for the API, what a client of it sees; for the web app,
what a user sees.

## Что сделать

A numbered list of concrete steps:

- which packages, API modules, web features, tables and shared schemas are touched; a new table with
  its columns, keys, indexes and delete behavior;
- the endpoints: method and path, the zod schemas of the input and the response in
  `packages/shared`, status codes and error codes: validation failure, missing record, another
  user's or workspace's record, no token, conflict;
- the screens: what each shows, its loading, empty and error states, keyboard and pointer, 390 px
  width, both colour schemes;
- isolation and other security points (`ai/rules/security/`);
- the tests to write first;
- anything to be decided in the plan: phrase it as «решить в плане»; the assignee then stops after
  the plan and waits for the author's approval.

## Решения автора (<date>) _(optional)_

The author's answers given before the work starts: final for the assignee.

## Готово когда

Observable criteria that can be checked by hand: not "done", but "when X is requested, the API
answers Y" or "when the user does X, the screen shows Y".

## Риски и крайние случаи _(optional)_

What can break: data migration, timezones, concurrent writes, real-time updates arriving out of
order, and which other tasks or which side of the contract it affects.

## Вне скоупа _(optional)_

What is deliberately excluded; adjacent work goes into separate tasks, linked.

## Обязательно проверить и обновить

Keep the relevant lines, delete the rest. Copy them into the task as-is:

- [ ] `ai/superpowers/` — план (+ спека, если меняется поведение) одним коммитом до кода
- [ ] Тест до кода, в одном коммите с кодом; баг — сначала тест, который его воспроизводит
- [ ] Тест изоляции для данных пользователя или воркспейса (чужая запись → 404)
- [ ] `packages/shared` — zod-схемы запроса и ответа, если изменился контракт
- [ ] Миграция Prisma в репо, если изменилась схема БД
- [ ] OpenAPI — схемы запроса и ответа у новых и изменённых эндпоинтов
- [ ] MCP — tools модуля (`<модуль>.mcp.ts`) добавлены или изменены вместе с эндпоинтами; запретное
      — в решении `mcp-endpoint`
- [ ] README своей области (приложения, пакета или корневой) — фичи, настройка, скрипты, env,
      структура
- [ ] `ai/map.md`, `ai/map/` — карта своей области, если добавлен, переименован или удалён пакет,
      модуль, папка, маршрут, env-переменная, скрипт или файл инструментов
- [ ] `ai/rules/*`, `ai/skills/*` — если изменился паттерн
- [ ] `ai/decisions/` — датированная запись, если зафиксировано долгоживущее решение
- [ ] Справка: изменилось поведение, описанное в справке, или появился модуль — раздел справки (`uk`
      и `en`) обновлён в этой же задаче
- [ ] Доки в пределах лимитов `ai/rules/docs.md`; если лимит превышен — сократить

## Проверка

Copy into the task, the command under "Verification" in `AGENTS.md`, plus the manual line for an API
change and the one for a web change:

- [ ] `pnpm verify`
- [ ] Прогнано руками: запросы к каждому затронутому эндпоинту (curl) на своём сервере и своей БД,
      включая ошибки (валидация, 401, 404, чужая запись)
- [ ] Прогнано руками в браузере: десктоп и 390px, клавиатура и мышь, светлая и тёмная тема
