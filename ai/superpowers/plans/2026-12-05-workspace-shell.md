# Workspace shell

**Goal:** MY-419: the shell under `/w/<slug>`, the «Створіть простір» screen, the create dialog and
the header switcher. Behavior: the spec of the same name.

**Decisions:** none new; `route-guards-in-the-router`, `tanstack-query-for-server-state`,
`axios-base-service`, `config-driven-forms` and `own-components-and-css-modules` apply.

## Choices made in this plan

- **Feature.** `features/workspaces`: `workspaces-service`, `workspaces-query` (list and by slug),
  `hooks` (`useWorkspaces`, `useCreateWorkspaceMutation`, `useCreateWorkspace`),
  `create-workspace-form`, `create-workspace-dialog`, `workspace-switcher`, `utils`
  (`openWorkspaceHome`, `loadWorkspace`).
- **Routes.** `_shell/index` (`beforeLoad` redirects to a workspace, the component is
  `NoWorkspacePage`), `_shell/w/$slug` (loader, `notFoundComponent`), `_shell/w/$slug/index`
  (overview), `_shell/w/$slug/$` (not found with the sidebar). `ROUTES.WORKSPACE` is `/w/$slug`.
- **Loader.** `loadWorkspace` fetches with `staleTime: 0` on every entry, because the `GET` is also
  what stores the last opened workspace; the API's `404` becomes the router's `notFound()`, other
  errors reach the router's error handling. The loaded workspace is the loader data.
- **Sidebar only in a workspace.** `BaseLayout` reads the loader data of the workspace route
  (`useMatch` with `shouldThrow: false`); no data (the create screen, a `404`) means no sidebar and
  no menu button, and the layout gets a modifier class without the sidebar column. `Sidebar` takes
  the `slug` and links to `/w/<slug>`.
- **Create form.** `Form` with `createWorkspaceRequestSchema`, one field `name`; no slug field (the
  schema field stays optional, the API builds it). `useCreateWorkspace` runs the mutation, then
  navigates to the new slug; the mutation invalidates the list. The dialog is the `Dialog` of
  `@atrium/ui`; the switcher owns its open state.
- **Switcher.** `Menu` of `@atrium/ui` with `MenuItemRadio` per workspace and a `MenuItem` to
  create; the names come from the list query, the open one from the route params. The header only
  renders `<WorkspaceSwitcher />`.
- **E2E.** The login scenario now lands on the «Create your workspace» screen at `/` (a fresh user
  has no workspace); no scenario is added.

## Tasks

Commits on `my-419-workspace-shell`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Workspace routes.** Service and queries, `ROUTES.WORKSPACE`, the routes, the loader, the
   redirect from `/`, the sidebar slug, the layout without a sidebar, the not-found cases (`feat:`).
   Test first: the router spec (last opened, first of the list, `404` page, sidebar only inside a
   workspace, `redirect` to a workspace) and the sidebar spec.
3. **Create a workspace.** The form, `NoWorkspacePage`, the mutation, the translations, the e2e
   expectation (`feat:`). Test first: the create-form spec (request body, field error, navigation)
   and the router spec for the empty `/`.
4. **Switcher.** The switcher with the list, switching and the create dialog in the header
   (`feat:`). Test first: the switcher spec and the header spec.
5. **Docs.** `ai/map.md` (cut elsewhere to stay under 12288 bytes), `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. No browser run by the agent; the controller opens the app at 390 px and
desktop width in both schemes.
