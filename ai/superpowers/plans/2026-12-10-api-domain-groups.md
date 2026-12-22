# Domain groups in `apps/api/src/modules`

**Goal:** MY-614: `modules/` is laid out by groups (`identity`, `workspaces`, `tracker`) and
`AppModule` lists the three group modules instead of every feature. Refactoring only (folder moves
and three new modules that hold a list of imports): the behavior, the routes, the providers, the
dependencies between the existing Nest modules and the OpenAPI document do not change, so there is
no spec. Third issue of the stage «12. Порядок в API».

**Decisions:** `api-layout-after-swoosh` (flat files in a feature),
`api-subfeatures-in-the-parent-folder` (a sub-feature moves with its feature, unchanged inside),
`api-import-order-by-role` (the order is `pnpm lint:fix`, never by hand), `nest-decorator-metadata`
(an injected class stays a value import), `relative-imports-inside-a-feature`.

## Author's decisions (2026-12-10, final)

- Groups: `identity` = `users`, `sessions`, `auth`, `account`, `password-reset`, `admin`;
  `workspaces` = `workspaces`, `members`, `invites`; `tracker` = `projects` (with `guests`),
  `statuses`, `labels`, `tasks` (with `comments`, `feed`, `history`, `board`). `system`, `audit`,
  `realtime` stay in `modules/`.
- One rule `group/feature`: the feature `workspaces` lives in `modules/workspaces/workspaces/`,
  imported as `@modules/workspaces/workspaces`. Its module stays `WorkspacesModule`; the group
  module is `WorkspacesGroupModule`.
- A group has no barrel `index.ts`: code imports a feature folder, never a group.
- File and class names do not change, only folders; moves are `git mv`.

## 1. Source moves (`apps/api/src/modules/`)

Whole folders, contents unchanged except import paths:

| From                                                    | To                         |
| ------------------------------------------------------- | -------------------------- |
| `users/`                                                | `identity/users/`          |
| `sessions/`                                             | `identity/sessions/`       |
| `auth/`                                                 | `identity/auth/`           |
| `account/`                                              | `identity/account/`        |
| `password-reset/`                                       | `identity/password-reset/` |
| `admin/`                                                | `identity/admin/`          |
| `workspaces/`                                           | `workspaces/workspaces/`   |
| `members/`                                              | `workspaces/members/`      |
| `invites/`                                              | `workspaces/invites/`      |
| `projects/` (+ `guests/`)                               | `tracker/projects/`        |
| `statuses/`                                             | `tracker/statuses/`        |
| `labels/`                                               | `tracker/labels/`          |
| `tasks/` (+ `comments/`, `feed/`, `history/`, `board/`) | `tracker/tasks/`           |
| `system/`, `audit/`, `realtime/`                        | stay                       |

`workspaces/` goes into itself: `git mv workspaces _ws`, `mkdir workspaces`,
`git mv _ws workspaces/workspaces` (one commit, no leftover). New files:
`identity/identity.module.ts`, `workspaces/<file>`, `tracker/tracker.module.ts` (section 3). Nothing
else is added: no index in a group.

## 2. Test moves (`apps/api/tests/`)

Rule (the MY-613 rule extended by one level): tests mirror `src/modules`:
`tests/<kind>/<group>/<feature>/`. A feature with several spec files gets a folder, a feature with
one spec file a file named after it directly in the group folder
(`unit/identity/auth.utils.spec.ts`); a loose file or a folder named after a part of a feature
(`invite-link`, `workspace-audit`, `workspace-member`, `workspace-delete-transfer`,
`password-reset-openapi`) goes into the folder of the feature that owns the code, keeping its name;
names of files and of the folders below a feature do not change. Cross-cutting specs (`audit`,
`system`, `realtime`, `common/*`, `shared/*`) stay where they are. `support/` stays.

`tests/e2e`:

| From                                                                                                               | To                                                          |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `account/` (4), `admin/` (4), `auth/` (8)                                                                          | `identity/account/`, `identity/admin/`, `identity/auth/`    |
| `password-reset.e2e.spec.ts`, `password-reset-openapi.e2e.spec.ts`                                                 | `identity/password-reset/`                                  |
| `invites/` (3), `invite-link.e2e.spec.ts`                                                                          | `workspaces/invites/`                                       |
| `members/` (4)                                                                                                     | `workspaces/members/`                                       |
| `workspaces.e2e.spec.ts`, `workspace-delete-transfer.e2e.spec.ts`, `workspace-audit/` (4), `workspace-member/` (2) | `workspaces/workspaces/` (same names inside)                |
| `projects/` (9, with `guests.e2e.spec.ts`), `statuses/` (6), `labels/` (4)                                         | `tracker/projects/`, `tracker/statuses/`, `tracker/labels/` |
| `tasks/` (11 files and `comments/`, `feed/`, `history/`)                                                           | `tracker/tasks/` (same structure)                           |
| `audit/` (4), `system.e2e.spec.ts`                                                                                 | stay                                                        |

`tests/integration`:

| From                                                                                                    | To                                                                                    |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `auth/` (2)                                                                                             | `identity/auth/`                                                                      |
| `account.integration.spec.ts`, `password-reset.integration.spec.ts`                                     | `identity/account.integration.spec.ts`, `identity/password-reset.integration.spec.ts` |
| `admin.integration.spec.ts`, `admin-reset-link.integration.spec.ts`                                     | `identity/admin/` (2 files)                                                           |
| `invites.integration.spec.ts`, `invite-link.integration.spec.ts`                                        | `workspaces/invites/` (2 files)                                                       |
| `members.integration.spec.ts`                                                                           | `workspaces/members.integration.spec.ts`                                              |
| `workspaces.`, `workspace-audit.`, `workspace-delete-transfer.`, `workspace-member.integration.spec.ts` | `workspaces/workspaces/` (4 files, same names)                                        |
| `projects.integration.spec.ts`, `projects/` (`guests`, `manage`)                                        | `tracker/projects/` (3 files)                                                         |
| `labels.integration.spec.ts`, `statuses.integration.spec.ts`                                            | `tracker/labels.integration.spec.ts`, `tracker/statuses.integration.spec.ts`          |
| `tasks.integration.spec.ts`, `tasks-list.integration.spec.ts`, `tasks/` (`comments`, `feed`, `history`) | `tracker/tasks/` (5 files, same names)                                                |
| `realtime-events/`, `realtime.`, `redis.`, `prisma.`, `email-domains.integration.spec.ts`               | stay (`email-domains` scans the folder recursively)                                   |

`tests/unit` (one spec per feature stays a file; `tasks` has two):

| From                                                                                                                                          | To                               |
| --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `auth.utils`, `password-reset.utils`, `sessions.utils`, `users.utils` `.spec.ts`                                                              | `identity/` (same names)         |
| `invites.utils.spec.ts`, `workspaces.utils.spec.ts`                                                                                           | `workspaces/` (same names)       |
| `statuses.utils.spec.ts`                                                                                                                      | `tracker/statuses.utils.spec.ts` |
| `tasks.utils.spec.ts`, `tasks-list.utils.spec.ts`                                                                                             | `tracker/tasks/` (same names)    |
| `closed-at`, `token` (`shared/utils`), `errors`, `prisma`, `request-context`, `validate-env` (`common`), `realtime.utils`, `redis-io.adapter` | stay                             |

Import depth. Specs reach `support/` by relative paths, and the depth changes by one: the deepest
today is `e2e/tasks/comments/x.spec.ts` (`../../../support/`, three levels); after the move it is
`e2e/tracker/tasks/comments/x.spec.ts` (`../../../../support/`, four levels). The ESLint rule orders
four `../` levels by role, so no test goes deeper and none falls into the unordered group. The
rewrite adds one `../` to every moved test that imports `support/` (a one-level change, by a script,
then `pnpm lint:fix`); `vi.mock` factories with `await import('../../support/...')` (`auth/login`,
`auth/rate-limits`) get the same extra `../`, checked by grep.

## 3. The group modules

Three new modules, each only `imports`: no controllers, providers or exports. Each imports the
modules of its group; the order follows the order in which `AppModule` lists them today, which keeps
the order of controllers (section 6).

| File                                    | Class                   | `imports`, in order                                                                                       |
| --------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `identity/identity.module.ts`           | `IdentityModule`        | `UsersModule`, `SessionsModule`, `AuthModule`, `AccountModule`, `AdminModule`, `PasswordResetModule`      |
| `workspaces/workspaces-group.module.ts` | `WorkspacesGroupModule` | `WorkspacesModule`, `MembersModule`, `InvitesModule`                                                      |
| `tracker/tracker.module.ts`             | `TrackerModule`         | `ProjectsModule`, `StatusesModule`, `LabelsModule`, `TasksModule`, `TaskCommentsModule`, `TaskFeedModule` |

`TaskHistoryModule` is not listed: it has no routes and `tasks` / `projects` / `members` /
`statuses` already import it; `TaskCommentsModule` and `TaskFeedModule` are listed as `AppModule`
lists them today. Every module is imported from its feature folder (`@modules/identity/auth`,
`@modules/tracker/tasks/comments`); a group module itself is imported by its file
(`@modules/identity/identity.module`), since a group has no index.

**The file name of the workspaces group** (recommendation, the orchestrator decides):
`workspaces-group.module.ts`. The file name is the class name in kebab case everywhere in the API,
and `workspaces.module.ts` in the group root would sit above the feature's own
`workspaces/workspaces.module.ts` with a different class, which is confusing in search and in editor
tabs. Alternative: `workspaces.module.ts` as the issue says (the three groups then all follow
`<group>.module.ts`; the class name differs from the file name only there).

## 4. `AppModule`

Today (21 imports): `ConfigModule`, `PrismaModule`, `RedisModule`, `SystemModule`, `UsersModule`,
`SessionsModule`, `AuthModule`, `AuditModule`, `AccountModule`, `AdminModule`, `WorkspacesModule`,
`MembersModule`, `InvitesModule`, `ProjectsModule`, `StatusesModule`, `LabelsModule`, `TasksModule`,
`TaskCommentsModule`, `TaskFeedModule`, `RealtimeModule`, `PasswordResetModule`.

After (nine, the maximum): `ConfigModule`, `PrismaModule`, `RedisModule`, `SystemModule`,
`IdentityModule`, `WorkspacesGroupModule`, `TrackerModule`, `AuditModule`, `RealtimeModule`.
`SystemModule` stays before the groups: its `GET /api/v1` and `/health` are first in the document
today.

## 5. How code imports across features

All of it follows `ai/rules/style.md` "Relative inside, alias across" unchanged: relative inside a
feature and a sub-feature, an alias across features; a group is just a path segment of the alias.

| Case                                                                                      | Import                                                                           |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| inside one feature (`auth.service` → `auth.dto`)                                          | `./auth.dto`; a sub-feature to its parent `../tasks.constants`                   |
| one group, another feature (`labels` → `projects`)                                        | `@modules/tracker/projects` (an alias, never `../projects`)                      |
| across groups (`tasks` → `realtime`, `members` → `tasks/history`, `workspaces` → `users`) | `@modules/realtime`, `@modules/tracker/tasks/history`, `@modules/identity/users` |
| a test, `src/scripts/admin-reset-link.ts`, `main.ts`, `tests/support/integration.ts`      | the same alias: `@modules/identity/admin`, `@modules/realtime` (unchanged)       |
| the group module in `app.module.ts`                                                       | `@modules/identity/identity.module` (the only file import of a group)            |

Two cases are not covered by the rule text today and are written down in `ai/rules/architecture.md`:
(a) a group has no index, so the feature folder is the unit another module imports; (b) a group
module is imported by its file by `AppModule`, the one exception to "outside a folder imports the
folder, never a file inside". The relative-imports rule itself does not change: no feature imports
another by a relative path today (grep: only sub-features use `../`), and deeper than two levels is
already "alias". Direct file imports of utils by tests (`@modules/auth/auth.utils`) keep their form
with the new prefix. The sort of `@modules/*` lines is natural order by path, so `pnpm lint:fix`
re-sorts every file; I will not order imports by hand.

The rewrite is a script (node, in the scratchpad, not committed): every `@modules/<feature>` becomes
`@modules/<group>/<feature>` for the features of the group being moved, then `pnpm lint:fix`.

## 6. The order of the OpenAPI document

Nest scans modules depth first in the order of `imports` (a module is inserted into the container
before its imports are visited), and `SwaggerModule.createDocument` walks `container.getModules()`
in that insertion order, controllers of a module in their order. Tags are set per operation
(`ApiTags`); the document has no global `tags` list, so only `paths` order matters. Paths therefore
follow the controllers' order today: System, Auth, Account, Admin, PasswordReset (inside
`AdminModule`'s imports), Workspaces (+ WorkspaceAudit), Members, Invites (+ InviteLink), Projects
(+ Guests), Statuses, Labels, Tasks (+ Board), TaskComments, TaskFeed.

The new `AppModule` and the group modules list their features in exactly that order (section 3 and
4), and the modules without controllers (`Audit`, `Realtime`, `Users`, `Sessions`, `TaskHistory`,
`Throttler`, `Jwt`) cannot change it. So the document should be byte-identical.

How I check it early, before any real move: on the unchanged tree I build `main`, start it and save
the baseline (`/openapi.json`). Then, as a throwaway spike in the scratchpad copy of the tree
(nothing committed), I add the three group modules and the nine-import `AppModule` over the current
folders, rebuild and diff against the baseline. If it differs the cause is visible at once, and the
real moves have not started.

If it cannot be made identical by the order of `imports`: no edit of swagger decorators or setup.
The fallback the orchestrator already accepts: the documents are equal after sorting object keys
(same paths, operations, schemas, tags), and the report lists the old and the new order of paths.
Anything beyond that, I ask.

## 7. Commits (each passes `pnpm lint`, `pnpm typecheck`, `pnpm --filter @atrium/api test`)

1. This plan (alone).
2. `refactor:` `workspaces`, `members`, `invites` → `workspaces/`, with their tests (`workspaces`
   into `workspaces/workspaces`); importers and `app.module.ts` point at the new aliases.
3. `refactor:` `users`, `sessions`, `auth`, `account`, `password-reset`, `admin` → `identity/`, with
   their tests; `src/scripts/admin-reset-link.ts` and `app.module.ts` follow.
4. `refactor:` `projects`, `statuses`, `labels`, `tasks` → `tracker/`, with their tests.
5. `refactor:` the group modules and the nine imports of `AppModule`.
6. `docs:` `ai/rules/architecture.md` (the layers table, the group rule, the index rule, the
   sub-feature paths), `ai/rules/style.md` and `ai/rules/testing.md` where they name a path,
   `ai/rules/security.md` (paths of `modules/workspaces`, `modules/admin`, `modules/members`), the
   decision record `api-domain-groups` and its index line, `ai/map/api.md`, `ai/map.md`,
   `README.md`.

Moves are `git mv`; each commit is checked for pure renames with `git diff -M --stat`. Moving a test
and the code it covers in one commit keeps every commit green: the tests import by alias, so they
break only when their source moves.

## 8. Places that name module paths (grep)

- Config: `apps/api/tsconfig.json`, `.swcrc` (`@modules/*`), `vitest.config.mts`
  (`tsconfigPaths: true`, the test `include` globs are recursive), `nest-cli.json` (no module path):
  the star already matches nested paths (`@modules/tasks/history` works today), so no change;
  confirmed by the build, the tests and a server start. `eslint.config.js` (`^@modules/`) and
  `stylelint.config.js`, `.gitignore`: no change.
- Code: `src/app.module.ts`, `src/main.ts` (`@modules/realtime`, unchanged),
  `src/scripts/admin-reset-link.ts` (`@modules/admin` → `@modules/identity/admin`),
  `tests/support/integration.ts` (`@modules/realtime`, unchanged), and every `@modules/*` import in
  `src` and `tests` (the script above).
- `apps/web`, `packages/*`: no reference to API module paths (grep).
- Docs: `ai/rules/architecture.md`, `ai/rules/style.md` (the alias list stays),
  `ai/rules/testing.md` (the test layout line), `ai/rules/security.md`, `ai/map/api.md`,
  `ai/map.md`, `README.md` (the tree under `modules/` and the architecture note),
  `ai/decisions/README.md`. Old decision records and `ai/superpowers/` are history: not edited.

## 9. Questions and answers

1. File of the workspaces group module: `workspaces-group.module.ts` (working answer, the author has
   not decided).
2. `AppModule` imports a group module by its file; written into `architecture.md` as the one
   exception (working answer).
3. The audit tests do not move: `audit` is outside the groups, so
   `tests/integration/audit*.integration.spec.ts` stay loose.
4. A unit spec of a feature is a file in the group folder; a folder only for several files (the
   MY-613 rule).

## Verification

- Before any move: the API built from `main`, started, `/openapi.json` saved as the baseline; the
  spike of section 6.
- The suite of `AGENTS.md` and `test:integration` on throwaway containers; the built API started: no
  undefined-module or circular-dependency warning, `/health` 200, `/openapi.json` compared with the
  baseline; `admin-reset-link` run once; by hand with curl at least one route of every moved
  feature, the happy path and an error case.
