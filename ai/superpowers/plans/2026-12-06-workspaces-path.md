# Workspace address

**Goal:** MY-470: the workspace address moves from `/w/<slug>` to `/workspaces/<slug>`, and the old
addresses redirect. Behavior: the spec of the same name.

**Decisions:** `route-guards-in-the-router` (a redirect is a `beforeLoad` that throws `redirect`).

## Choices made in this plan

- **A rename of the route folder.** `routes/_shell/w/$slug*` moves to `routes/_shell/workspaces/$slug*`
  with `git mv`; the route ids, `ROUTES` and the typed `to` of `SidebarLinkProps` take the new path.
  Nothing else changes in the screens.
- **The redirect is one splat route, `routes/_shell/w/$.tsx`.** Its `beforeLoad` throws
  `redirect({ to: '/workspaces/<splat>', search: true, replace: true })`: the nested path comes from
  the splat, `search: true` keeps the query, `replace` keeps the old address out of the history. It
  lives under `_shell`, so a visitor without a session still goes through the login first, with the
  old address in `?redirect`, and is redirected on the way back. It cannot loop: `/workspaces/...`
  is not matched by `/w/$`. Alternatives: a redirect in the Vite dev server or a host rewrite (does
  not cover the SPA in tests or another host), and a second copy of the workspace routes (two
  screens for one address).
- **No other place builds `/w/`.** The invite link is `/invite/<token>`, and the API and `shared` hold
  no web address of a workspace; only the web routes, the e2e scenario and the docs do.

## Layout

- `apps/web/src/app/routes/_shell/workspaces/` (renamed), `routes/_shell/w/$.tsx` (the redirect),
  `route-tree.gen.ts` (generated, committed).
- `shared/config/routes.config.ts`, `app/types/sidebar-item.types.ts`, the two `getRouteApi` hooks and
  `useOpenWorkspace`: the new route ids.
- `apps/web/e2e/invite-join.e2e.spec.ts`, `README.md`, `ai/map/web.md`.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Address.** The rename, the redirect route and the generated tree (`feat:`). Test first: every
   workspace screen opens at the new address; `/w/ada-lab/log?page=2` ends at
   `/workspaces/ada-lab/log?page=2`, the history has one entry, and a visitor without a session is
   sent to the login with the old address, then lands on the new one.
3. **Docs and e2e.** The Playwright paths, the README and the map (`docs:`).

## Verification

The checks of `AGENTS.md`. Playwright cannot run here (no browsers); the controller opens the
addresses in a browser.
