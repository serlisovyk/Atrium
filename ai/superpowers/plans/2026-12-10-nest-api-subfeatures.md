# Sub-features of tasks and projects inside their parent folders

**Goal:** MY-613: `task-comments`, `task-feed`, `task-history`, the board controller and the project
guests move into the folder of the feature they belong to. Refactoring only (file moves): the
behavior, the routes, the providers, the dependencies between Nest modules and the OpenAPI document
do not change, so there is no spec. Second issue of the stage «12. Порядок в API».

**Decisions:** `api-layout-after-swoosh` (flat files, an `index.ts` per imported folder; this change
adds the sub-feature folder to it, see the new record), `nest-decorator-metadata` (an injected class
stays a value import), `api-import-order-by-role` (the order is `pnpm lint:fix`, never by hand),
`relative-imports-inside-a-feature`.

## Author's decisions (2026-12-10, final)

- Sub-features go into the parent folder; `TaskCommentsModule`, `TaskFeedModule`,
  `TaskHistoryModule` stay separate Nest modules; file and class names do not change.
- Project guests have no Nest module: `ProjectGuestsController` and `ProjectGuestsService` stay a
  controller and a provider of `ProjectsModule`; only the files move to `projects/guests/` with an
  `index.ts`, and `projects.module.ts` imports them from `./guests`. Reason: the minimal variant, no
  change to the module graph and to the order of routes in the OpenAPI document.
- The board: `tasks/board/board.controller.ts` with an `index.ts`; `BoardController` stays a
  controller of `TasksModule`.
- `TASK_NOT_FOUND_MESSAGE` is declared once, in `tasks/tasks.constants.ts`.
- Relative imports from parent folders are ordered by role too, at every level (`../`, `../../`,
  ...): the farthest level first, inside a level the roles of the sibling list, then the others
  alphabetically. A `build:` commit with the ESLint config and the docs goes right after this plan.

## Imports (decided here, written into `ai/rules/architecture.md`)

- The index of `modules/tasks/` stays `export { TasksModule }`: it does not re-export its
  sub-feature folders. Another feature imports a sub-feature by its own folder, never through
  `@modules/tasks`: `@modules/tasks/history` (`members`, `projects`, `statuses`, tests),
  `@modules/tasks/comments`, `@modules/tasks/feed` (`app.module.ts`). Through `@modules/tasks` a
  `projects` ↔ `tasks` cycle would appear.
- A sub-feature belongs to its parent feature, so it imports the parent's files relatively: the
  constants file with `../tasks.constants` (one level up; that file imports only `@atrium/shared`,
  so there is no file cycle). It never imports the parent's index or `@modules/tasks`. A parent
  imports a sub-feature through the sub-feature's index (`./history`, `./board`, `./guests`), never
  a file inside it.
- `projects/guests/` needs `PROJECT_NOT_FOUND_MESSAGE` and `ProjectParamsDto`:
  `../projects.constants`, `../projects.dto`. `board` needs `TasksService`, `TasksParamsDto`,
  `BoardReadDocs`, `TasksTagDocs`: the same way, `../tasks.service`, `../tasks.dto`,
  `../tasks.swagger`.
- The role of a sibling is matched only for `./x.service`; `../tasks.constants` falls into the group
  of the other relative paths. It is the same set of lines the file already has, and `pnpm lint:fix`
  places them. Deep relative imports with a role suffix (`../x.service`) are listed in the report.

## Moves (`git mv`)

Source, `apps/api/src/modules/`:

| From                                  | To                                              |
| ------------------------------------- | ----------------------------------------------- |
| `task-comments/*` (9 files)           | `tasks/comments/*`                              |
| `task-feed/*` (9 files)               | `tasks/feed/*`                                  |
| `task-history/*` (4 files)            | `tasks/history/*`                               |
| `tasks/board.controller.ts`           | `tasks/board/board.controller.ts` + `index.ts`  |
| `projects/project-guests.*` (6 files) | `projects/guests/project-guests.*` + `index.ts` |

Tests, `apps/api/tests/`. A sub-feature with several test files gets a folder under its parent's;
one with a single file keeps a file named after it beside the parent's tests, as
`projects/guests.e2e.spec.ts` and `tasks/board.e2e.spec.ts` already do:

| From                                                             | To                                                |
| ---------------------------------------------------------------- | ------------------------------------------------- |
| `e2e/task-comments/*.e2e.spec.ts` (4)                            | `e2e/tasks/comments/`                             |
| `e2e/task-feed/*.e2e.spec.ts` (3)                                | `e2e/tasks/feed/`                                 |
| `e2e/task-history/*.e2e.spec.ts` (5)                             | `e2e/tasks/history/`                              |
| `integration/task-comments.integration.spec.ts`                  | `integration/tasks/comments.integration.spec.ts`  |
| `integration/task-feed.integration.spec.ts`                      | `integration/tasks/feed.integration.spec.ts`      |
| `integration/task-history.integration.spec.ts`                   | `integration/tasks/history.integration.spec.ts`   |
| `integration/project-guests.integration.spec.ts`                 | `integration/projects/guests.integration.spec.ts` |
| `e2e/tasks/board.e2e.spec.ts`, `e2e/projects/guests.e2e.spec.ts` | stay (already named after the sub-feature)        |

Relative imports of the moved tests (`../../support/*`) get one `../` more or less as the depth
changes.

## Steps (each commit green: lint, typecheck, tests)

1. This plan (alone).
2. `build:` the ESLint config orders the `../` imports by role at each level; `ai/rules/style.md`,
   the record `api-import-order-by-role`.
3. `refactor:` `task-history` → `tasks/history`, with its tests; the importers (`tasks`, `members`,
   `projects`, `statuses`, `project-guests`) point at `@modules/tasks/history` or `./history`.
4. `refactor:` `task-comments` → `tasks/comments` and `task-feed` → `tasks/feed`, with their tests;
   `app.module.ts` imports them by the new aliases.
5. `refactor:` the board controller → `tasks/board/`, the guests → `projects/guests/`, with their
   tests.
6. `refactor:` `TASK_NOT_FOUND_MESSAGE` once, in `tasks/tasks.constants.ts`.
7. `docs:` `ai/rules/architecture.md` ("The API is flat" and the sub-feature imports), the decision
   record and its index line, `ai/map/api.md`, `ai/map.md` and `README.md` where they list the
   folders.

## Verification

- Before any change: the API built from `main`, started, `/openapi.json` saved as the baseline.
- The suite of `AGENTS.md`; the integration tests on throwaway containers (file-level cycles show at
  runtime, not in typecheck); the built API started: no undefined-module or circular-dependency
  warning, `/health` 200, `/openapi.json` byte-identical to the baseline; by hand with curl: the
  moved routes (happy path and error cases) and a route that writes task history.
