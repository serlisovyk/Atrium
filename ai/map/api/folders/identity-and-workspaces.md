# Map: API, identity, audit and workspaces

`apps/api`: accounts, audit and workspaces. Routes are in OpenAPI. The index is `README.md`.

| Folder / file                                     | Holds                                                   |
| ------------------------------------------------- | ------------------------------------------------------- |
| `src/modules/identity/auth/`                      | register, login, refresh, logout, `me`; `AuthGuard`     |
| `src/modules/identity/account/`                   | the account: update, password, log out everywhere       |
| `src/modules/identity/admin/`                     | `/admin`: users, ban, unban, audit (`@ServerAdmin()`)   |
| `src/modules/identity/password-reset/`            | reset links: the public check and reset                 |
| `src/modules/identity/{users,sessions}/`          | `UsersService`, `SessionsService`; no routes            |
| `src/modules/audit/`                              | `AuditService`, `AuditEventsRepository`, raw filters    |
| `src/modules/workspaces/access/`                  | `WorkspaceAccessService` (leaf), `@WorkspaceMember`     |
| `src/modules/workspaces/workspaces/`              | workspace CRUD, transfer, audit                         |
| `src/modules/workspaces/members/`                 | members: list, change a role, remove, leave             |
| `src/modules/workspaces/members/project-members/` | who a mention in a project can name                     |
| `src/modules/workspaces/invites/`                 | invite links: create, list, revoke, preview, join       |
| `src/scripts/`                                    | the console entries: reset link, demo seed, maintenance |
| `src/scripts/demo/`                               | the demo seed: runner, registry, a scenario per area    |

Each module keeps its Prisma queries in its own `*Repository`; a module's bus events are its `*_BUS_EVENT` constants.
