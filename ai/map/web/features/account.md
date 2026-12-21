# Map: web app, account and workspaces

| Feature folder            | Holds                                                              |
| ------------------------- | ------------------------------------------------------------------ |
| `features/auth`           | login, registration, `SessionsSection`, `UserLink`, route guards   |
| `features/password-reset` | the reset-by-link screen                                           |
| `features/account`        | the account page: the profile and password sections                |
| `features/access-tokens`  | personal access tokens: the list, create dialog, revoke, MCP guide |
| `features/preferences`    | language, theme, accessibility settings                            |
| `features/workspaces`     | `WorkspaceLayer`, the switcher, the workspace settings sections    |
| `features/members`        | the members page: roles, removal, leave, transfer                  |
| `features/invites`        | invite links: create, list, revoke; the join page                  |
| `features/audit`          | the workspace and account audit logs, `AuditFilters`               |
| `features/admin`          | the server admin's users and background jobs pages                 |
| `features/onboarding`     | `FirstSteps` on the overview page                                  |
| `features/privacy`        | the privacy text `content/{uk,en}/`                                |
