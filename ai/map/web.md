# Map: web app

`apps/web`. The index is `ai/map.md`.

| Folder / file                     | Holds                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `src/main.tsx`                    | the entry: mounts the app, imports `app/styles.css`                             |
| `src/app/`                        | `App`, `providers/`, `router.ts`, `routes/`, `types/`                           |
| `src/app/layout/`                 | `components/` (`BaseLayout`, `ContentColumn`, ...), `hooks/`, `sidebar-store/`  |
| `src/pages/`                      | the pages the routes render, `types/` their props                               |
| `src/features/<name>/`            | a feature: an index, role folders, `testing/` (spec stubs)                      |
| `src/shared/forms/`               | `Form`: a schema and a field array; `components/`, hook, utils                  |
| `src/shared/api/`                 | `API`, `BaseService`, `401` refresh, query client, API errors                   |
| `src/shared/components/`          | `ButtonLink` (a router link as a `Button`), `Pager`, `Logo`, `ConnectionStatus` |
| `src/shared/markdown/`            | `Markdown` (react-markdown, no raw HTML), `MarkdownLink`                        |
| `src/shared/toast/`               | `useToastStore` (one message) and its hooks, shown by `ToastHost`               |
| `src/shared/session/`             | `useAuthStore` (the token), `useAccessToken`                                    |
| `src/shared/realtime/`            | the socket, `RealtimeConnection`, room and event hooks, the offline flag        |
| `src/shared/config/`              | `ROUTES`, `API_ROUTES` (API paths), `API_QUERY_KEYS`                            |
| `src/shared/constants/`, `utils/` | `APP_NAME`, `MODULES`; `storage` (zod), `safeStorage`, `isMacPlatform`          |
| `src/shared/i18n/`                | i18next in `uk` and `en`, the locales, `utils/`                                 |
| `src/shared/testing/`             | generic test helpers: rendering, a `fetch` stub                                 |
| `public/`, `index.html`           | favicons, manifest, `og-image.png`, `robots.txt`; the meta tags                 |
| `vite.config.ts`                  | router plugin, React Compiler, dev proxy; `vitest.config.ts`                    |
| `e2e/`                            | Playwright: the config (starts both servers), the scenarios                     |

- Real-time: one socket per tab (`RealtimeConnection`, root route); `WorkspaceLayer` and `ProjectLayer` join rooms and invalidate on events; `ProjectPresence` shows who else is there; a server disconnect refreshes the token and reconnects.
- Audit log: every row of `features/audit` shows a lucide icon in a coloured circle (`danger`, `people`, `settings`); the type to icon and category map is `AUDIT_EVENT_ICONS` in its `constants/`, an unknown type gets a neutral default.
- Rows motion: `useRowMotion` (`shared/hooks`) marks the rows of the first load `enter` and later ones `new` (`data-row-motion`); a `scope` change re-bases it. Four lists, not the overview.
- Routes: `_shell` (a session): `/`, `workspaces/$slug` (overview, `members`, `settings`, `log`, `projects`, `projects/$key` (a pathless `_project` layout with `projects/$key/tasks/$number` as a child), `projects/$key/settings`), `$`, `w/$` (redirects the old `/w/...` paths); `_account` (a session): `/account`, `/account/security`, `/account/shortcuts`, `/admin/users`, `/admin/audit`; `_auth` (guests): `/login`, `/register`, `/reset/$token`; `_open` (any): `/invite/$token`; `route-tree.gen.ts` committed.
- Scripts: `dev` (port 5173, proxies `/api` to `API_URL`), `build`, `typecheck`, `test`, `test:watch`, `test:e2e`.
- Content column: `ContentColumn` wraps the `Outlet` of `BaseLayout` (`--content-width`); a page asks for the narrow one (`--content-width-narrow`) with `data-content-width="narrow"`, the project page for the full width with `"wide"`. The overview shows members, recent events and invites.
- Page transitions: the router's `defaultViewTransition` runs only on a path change (`getPageTransitionTypes`); only `ContentColumn` fades (`page-content`, rules in the `ui` reset).
- Projects: `features/projects` holds the list, the create dialog, the project page and its settings page (rename, statuses, labels, guests, archive, delete by key; owner and admin, a member only the labels); the sidebar section (`SidebarProjects`) is in `app/layout` and reads the list through `useProjectGroups`; `loadProject` turns an unknown or malformed key into not-found; the create dialog copies the statuses and labels of a chosen project (`copyStatusesFrom`); the project page shows the `Board` and puts `CreateTaskButton` in its header (hidden in an archive and for a guest).
- Statuses: `features/statuses` holds the settings section of a project (`ProjectStatusesSection`: list, add and edit, up and down, delete moving the tasks); it reads through `useStatusesQuery` and `useTasksQuery` of `features/tasks`, which never imports it.
- Labels: `features/labels` holds the settings section (`ProjectLabelsSection`: add, edit, delete; the colours are the status ones) and `useLabelsQuery`, refreshed by `LABEL_*` events; `BoardCardLabels` shows two chips and «+N».
- Tasks: `features/tasks` holds the create dialog (`CreateTaskButton`, opened from a Zustand store that the `C` key also uses) and the estimate parser (15-minute steps, `1h 30m` or `1г 30хв`); its store carries the status a column asked for (`open(statusId)`), else the default one; it sends the chosen status as `statusId` of the create request; `useOpenProject` (projects) reads the project of the open page.
- Board: `features/board` reads `GET .../board` (`useBoardQuery`, its key under `projectTasks` so task mutations refresh it, and it seeds the statuses cache) and draws a column per status (`BoardColumn`, `StatusSwatch`, «+» through `useOpenCreateTask`) with `BoardCard`s that link to the task; the strip scrolls sideways and snaps one column at a time on a phone; a card is a size container that drops the priority and deadline to icons when narrow. Dragging (dnd-kit, `useBoardDrag`): a card moves inside a column and across columns by mouse, a 250 ms touch and the keyboard (`POST .../move` with its neighbours, optimistic through `useMoveCardMutation`, a toast on failure; a guest drags only their own, an archive nothing), an owner or admin reorders the columns by the title (`useMoveStatusMutation`, optimistic on the statuses and the board).
- Task dialog: `TaskDialog` renders in the `Outlet` of the project page at `projects/$key/tasks/$number`, so a row is a link and the page stays behind; it takes the task from the list query. One `Form` over `taskFormSchema` (`markdown` field type with an Edit / Preview switch, `isDisabled` per field; all fields disabled hides the submit), subtasks (`TaskSubtasks`, a subtask has none of its own), delete with `ConfirmDialog`, `TaskFeed` (history rows and comments, oldest first, infinite query under the task list key so `task:*` events refresh it; `useTaskFeedRealtime` hears `comment:*`; no form in an archive). `getTaskAccess` decides what a role may do (a guest: the status of their own task; an archive: nothing). Close: back when the history has an entry, else replace to the project; a task-to-task link replaces.
- Sidebars: `BaseLayout` takes a sidebar slot; `ShellLayout` fills it with `Sidebar`, `AccountLayout` with `AccountSidebar`; both use `SidebarShell` and one collapsed state.
- Account: the header `UserLink` opens `/account`; log out is in `SessionsSection`; `AccountShortcutsPage` lists the keys with `ShortcutsList`.
- Shortcuts: `features/shortcuts` holds the list, the key handler and the `?` dialog; `BaseLayout` passes `ShortcutsHost` the desktop flag and the sidebar toggle. `?` also fires on `Shift` + `Slash`; `ShortcutsList` lists the keys of the role, muted outside a workspace; `C` (new task) works on the page of an active project, is muted elsewhere and hidden for a guest.
