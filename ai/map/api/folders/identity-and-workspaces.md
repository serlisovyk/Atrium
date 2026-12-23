# Map: API, identity, audit and workspaces

`apps/api`: accounts, audit and workspaces. Routes are in OpenAPI. The index is `README.md`.

| Folder / file                                     | Holds                                                                   |
| ------------------------------------------------- | ----------------------------------------------------------------------- |
| `src/modules/identity/auth/`                      | auth routes, `JwtStrategy`, `JwtAuthGuard`, `deleted-users/`            |
| `src/modules/identity/oauth/`                     | sign-in through a provider: guard, state cookie, `github/` strategy     |
| `src/modules/identity/account/`                   | the account: update, avatar, password, logout everywhere, deletion, MCP |
| `src/modules/identity/mcp/`                       | `McpModule`: the MCP endpoint, its token check, `getMcpUserId`          |
| `src/modules/identity/password-reset/`            | reset links: the public check and reset                                 |
| `src/modules/identity/access-tokens/`             | personal access tokens: create, list, revoke, `findActive` for MCP      |
| `src/modules/identity/{users,sessions}/`          | `UsersService`, `ServerAdminsService`, `SessionsService`; no routes     |
| `src/modules/admin/accounts/`                     | `/admin`: users, ban, unban, audit (`@ServerAdmin()`)                   |
| `src/modules/platform/audit/`                     | `AuditService`, `AuditRepository`, raw filters                          |
| `src/modules/workspaces/access/`                  | `WorkspaceAccessService.resolveMember` (leaf), `@WorkspaceMember`       |
| `src/modules/workspaces/workspaces/`              | workspace CRUD, create, removal, departure, icon, transfer, audit, MCP  |
| `src/modules/workspaces/members/`                 | members: list, remove, leave, MCP; `MembersRoleService`: roles          |
| `src/modules/workspaces/members/project-members/` | who a mention in a project can name                                     |
| `src/modules/workspaces/invites/`                 | invites: create, list, revoke, MCP; `invite-link/`: preview, join       |
| `src/scripts/`                                    | the console entries: reset link, maintenance                            |

Each module keeps its Prisma queries in its own `*Repository`; the bus event names are in
`shared/constants`.
