# The features of the API are grouped by domain

Date: 2026-12-10 · Status: accepted

## Context

After `api-subfeatures-in-the-parent-folder` `apps/api/src/modules/` still listed 16 folders side by side, and
`AppModule` imported 21 modules in a row. Documents, chat, the planner, files, notifications and search are coming:
the list would reach about 30 entries that look unrelated. Atrium is a shared base with modules on top of it, and
the layout should say so.

## Decision

- `modules/` holds three groups and three cross-cutting modules: `identity` (`users`, `sessions`, `auth`, `account`,
  `password-reset`), `workspaces` (`workspaces`, `members`, `invites`), `tracker` (`projects`, `statuses`,
  `labels`, `tasks`, each with its sub-features); `system`, `audit` and `realtime` stay outside the groups.
- One rule `group/feature`: the feature `workspaces` lives in `modules/workspaces/workspaces/` and keeps the name
  `WorkspacesModule`; the group module is `WorkspacesGroupModule` in `workspaces-group.module.ts`.
- A group module (`IdentityModule`, `WorkspacesGroupModule`, `TrackerModule`) holds only the `imports` of the
  modules of its group; `AppModule` lists `ConfigModule`, `PrismaModule`, `RedisModule`, the three groups and the
  cross-cutting modules, at most nine. The order of the imports keeps the order of the controllers, so the OpenAPI
  document does not change.
- The server admin area is a fourth group, `admin` (`api-admin-group`).
- A group has no `index.ts`: code imports a feature folder (`@modules/identity/auth`), never the group; group
  indexes would give import cycles between `identity`, `realtime` and `workspaces`. `AppModule` imports each group
  module by its file, the one exception to "import the folder, not a file inside".
- The tests mirror the groups (`ai/rules/testing/`).

## Consequences

- A new domain is a new group; a new feature of a domain is a folder in its group and a line in the group module.
- Rejected: the flat list (it grows with every module); a split "with routes / without routes" (it separates what
  belongs together: `users` and `sessions` serve `auth` and have no routes); a barrel `index.ts` per group (cycles).
