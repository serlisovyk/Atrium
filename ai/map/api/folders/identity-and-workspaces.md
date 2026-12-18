# Map: API, identity, audit and workspaces

`apps/api`: accounts, audit and workspaces. A module row names its routes and its guard. The index is `README.md`.

| Folder / file                                     | Holds                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/modules/identity/auth/`                      | register, login, refresh, logout, `me`; `AuthGuard`, `@Public`                                     |
| `src/modules/identity/account/`                   | `GET`, `PATCH` account, `POST` `password`, `logout-all`                                            |
| `src/modules/identity/admin/`                     | `/admin`: `@ServerAdmin()` guard, users, ban, unban, audit                                         |
| `src/scripts/`                                    | `admin-reset-link.ts`, `demo-seed.ts`, `maintenance-run.ts`: the console entries                   |
| `src/scripts/demo/`                               | the demo seed: runner, registry, `DemoClock`, a scenario per area; `DemoDatesRepository`: Prisma   |
| `src/modules/audit/`                              | `AuditService`, `AuditEventsRepository`; `audit.sql.ts` builds the raw filters                     |
| `src/modules/workspaces/access/`                  | `WorkspaceAccessService` (leaf, global) and its repository, `@WorkspaceMember`, `CurrentWorkspace` |
| `src/modules/workspaces/workspaces/`              | CRUD, `transfer`, `audit`; `WorkspacesRepository`; `WORKSPACE_BUS_EVENT`                           |
| `src/modules/workspaces/members/`                 | list, change a role, remove, leave; `MembershipsRepository`; `MEMBER_BUS_EVENT`                    |
| `src/modules/workspaces/members/project-members/` | `GET .../projects/:key/members`: who a mention can name                                            |
| `src/modules/workspaces/invites/`                 | invite links: create, list, revoke, preview, join; hash only; `InvitesRepository`                  |
| `src/modules/identity/password-reset/`            | reset links and their repository: public check and reset; the admin makes the link                 |
| `src/modules/identity/{users,sessions}/`          | `UsersService`, `SessionsService` (`SESSION_BUS_EVENT`); a repository each; no routes              |
