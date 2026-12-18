# Map: web app, the app

The routes are `apps/web/src/app/route-tree.gen.ts` (generated, committed); the route files are
`src/app/routes/`. This file names the layouts and who may enter them.

## Layouts

| Layout (route file)   | Who enters  | What it is                                                |
| --------------------- | ----------- | --------------------------------------------------------- |
| `_shell`              | a session   | workspaces, projects, tasks: `ShellLayout` with `Sidebar` |
| `_account`            | a session   | account, saved, server admin: `AccountLayout`             |
| `_auth`               | guests only | login, registration, password reset: `AuthLayout`         |
| `_open`               | anyone      | an invite link                                            |
| `help`                | anyone      | the help: `HelpLayout`, a layout of its own               |
| `privacy`             | anyone      | the privacy text: `PrivacyLayout`, no sidebar             |
| `dev/ui`              | dev server  | the component showcase, absent from a build               |
| `_project` (pathless) | a session   | the project page and the task dialog route under `$key`   |

The server admin's routes call `requireServerAdmin` (`features/auth`).

## Where to look

| For                           | Look at                                                    |
| ----------------------------- | ---------------------------------------------------------- |
| the socket and room joins     | `shared/realtime`; `WorkspaceLayer`, `ProjectLayer`        |
| a toast                       | `shared/toast`; `ToastHost` in `app/layout`                |
| the tab title                 | `getPageHead`, `TitleHost` in `app/`                       |
| the error screen              | `RouteError`, `ErrorPage`; `reloadOnce` for a stale bundle |
| the content width, transition | `ContentColumn` in `app/layout`                            |
| the skip link, page focus     | `SkipLink`; `useFocusPageOnNavigate` in `app/hooks`        |
| row animation of lists        | `useRowMotion` in `shared/hooks`                           |
| audit log icons               | `AUDIT_EVENT_ICONS` in `features/audit`                    |
| the component showcase        | `features/ui-showcase`, route `dev/ui`                     |
