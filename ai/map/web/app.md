# Map: web app, the app

- Real-time: one socket per tab (`RealtimeConnection`, root route); `WorkspaceLayer` and `ProjectLayer` join rooms and invalidate on events; `ProjectPresence` shows who else is there; a server disconnect refreshes the token and reconnects.
- Audit log: every row of `features/audit` shows a lucide icon in a coloured circle (`danger`, `people`, `settings`); the type to icon and category map is `AUDIT_EVENT_ICONS` in its `constants/`, an unknown type gets a neutral default.
- Rows motion: `useRowMotion` (`shared/hooks`) marks the rows of the first load `enter` and later ones `new` (`data-row-motion`); a `scope` change re-bases it. Four lists, not the overview.
- Routes: `_shell` (a session): `/`, `workspaces/$slug` (overview, `members`, `settings`, `log`, `projects`, `projects/$key` (a pathless `_project` layout with `projects/$key/tasks/$number` as a child), `projects/$key/settings`), `$`, `w/$` (redirects the old `/w/...` paths); `_account` (a session): `/account`, `/account/security`, `/account/shortcuts`, `/admin/users`, `/admin/audit`; `_auth` (guests): `/login`, `/register`, `/reset/$token`; `_open` (any): `/invite/$token`; `route-tree.gen.ts` committed.
- Scripts: `dev` (port 5173, proxies `/api` to `API_URL`), `build`, `typecheck`, `test`, `test:watch`, `test:e2e`.
- Content column: `ContentColumn` wraps the `Outlet` of `BaseLayout` (`--content-width`); a page asks for the narrow one (`--content-width-narrow`) with `data-content-width="narrow"`, the project page for the full width with `"wide"`.
- Page transitions: only `ContentColumn` fades, and only on a path change (`getPageTransitionTypes`).
- Tab titles: each route's `head` is `getPageHead(matches, ...parts)` (`most specific · context · Atrium`, texts in `titles.*`); `TitleHost` (the router's `InnerWrap`) renders `HeadContent` and re-runs the heads on a language change; a failed or missing load gives the error or the not-found title; `index.html` has no `<title>`.
