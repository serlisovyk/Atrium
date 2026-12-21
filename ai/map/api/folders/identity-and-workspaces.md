# Map: API, identity, audit and workspaces

`apps/api`: accounts, audit and workspaces. Routes are in OpenAPI. The index is `README.md`.

| Folder / file                                     | Holds                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| `src/modules/identity/auth/`                      | register, login, refresh, logout, `me`; `AuthGuard`                 |
| `src/modules/identity/account/`                   | the account: update, password, log out everywhere                   |
| `src/modules/identity/password-reset/`            | reset links: the public check and reset                             |
| `src/modules/identity/access-tokens/`             | personal access tokens: create, list, revoke, `findActive` for MCP  |
| `src/modules/identity/{users,sessions}/`          | `UsersService`, `ServerAdminsService`, `SessionsService`; no routes |
| `src/modules/admin/accounts/`                     | `/admin`: users, ban, unban, audit (`@ServerAdmin()`)               |
| `src/modules/platform/audit/`                     | `AuditService`, `AuditRepository`, raw filters                      |
| `src/modules/workspaces/access/`                  | `WorkspaceAccessService.resolveMember` (leaf), `@WorkspaceMember`   |
| `src/modules/workspaces/workspaces/`              | workspace CRUD, transfer, its audit (`GET :slug/audit`)             |
| `src/modules/workspaces/members/`                 | members: list, change a role, remove, leave                         |
| `src/modules/workspaces/members/project-members/` | who a mention in a project can name                                 |
| `src/modules/workspaces/invites/`                 | invites: create, list, revoke; `invite-link/`: preview, join        |
| `src/scripts/`                                    | the console entries: reset link, maintenance                        |

Each module keeps its Prisma queries in its own `*Repository`; the bus event names are in `shared/constants`.
