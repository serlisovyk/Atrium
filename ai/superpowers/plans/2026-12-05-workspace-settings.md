# Workspace settings

**Goal:** MY-421: the settings page: name and address, ownership transfer, deleting. Behavior: the
spec of the same name.

**Decisions:** none new; `config-driven-forms`, `route-guards-in-the-router`,
`tanstack-query-for-server-state` and `relative-imports-inside-a-feature` apply.

## Choices made in this plan

- **A role that may not use the page gets the "not found" screen.** The route's `loader` waits for
  the parent (`parentMatchPromise`, which holds the workspace and the role of the viewer) and throws
  `notFound()` for a role outside `MANAGER_ROLES`. The `/w/$slug` route renders `NotFoundPage` for
  it, the same screen as for an unknown address under a workspace. The check is
  `requireWorkspaceManager` in `features/workspaces/utils`; a guard in `beforeLoad` cannot see the
  role, because the parent's loader has not run yet. `MANAGER_ROLES` moves from the layout constants
  to `features/workspaces` (the sidebar and the guard share it).
- **Where things live.** Name and address, and deleting, are the workspace itself:
  `features/workspaces` (`update-workspace-form`, `delete-workspace-section`, its dialog and form,
  hooks, service methods). Transfer needs the members query and the member avatars, and `workspaces`
  must not import `members` (the reverse import exists), so it lives in `features/members`
  (`transfer-workspace-section`, its dialog and form, `transfer-member-option`, hooks) and
  `membersService.transfer` calls the route.
- **One form each.** Name and address are one `<Form>` with `updateWorkspaceRequestSchema`. Deleting
  is a `<Form>` with `deleteWorkspaceRequestSchema` refined against the stored name (a function
  building the schema of the open workspace; the message is the field code `INVALID`), so a wrong
  name never leaves the browser, and the server's `400` lands on the same field. Transfer is a
  choice, not text: a native radio group in the dialog, outside `<Form>` (it has no field kind for
  it and gets none for one use).
- **After a save.** Same slug: `router.invalidate()` reloads the loaders, so the name changes
  everywhere. A new slug: the old workspace queries are removed and the list of workspaces is
  invalidated, then the router navigates to `ROUTES.SETTINGS` with the new slug, `replace`.
- **After a delete.** The workspace queries are removed, the list is invalidated, then `/` runs the
  same redirect as after leaving: the last workspace the API remembers (cleared by the delete), else
  the first, else the create screen.
- **After a transfer.** The list is invalidated, the router is invalidated (the role of the viewer
  is now `admin`), and the page opens `ROUTES.MEMBERS`, where the new roles show. The owner-only
  sections would vanish under the viewer's hands on the settings page otherwise.
- **Sidebar.** "Налаштування" becomes a `SidebarLink` to `ROUTES.SETTINGS`; `MANAGER_ITEMS` keeps
  only "Журнал". Nothing is added to `packages/ui`.

## Tasks

Commits on `my-421-workspace-settings`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Page and name form.** `ROUTES.SETTINGS`, the route with its role guard, `SettingsPage`, the
   update service method, mutation and form, the texts, the sidebar link (`feat:`). Test first: the
   page for each role (owner and admin see the form, member and guest the not-found screen), a save,
   a taken address at the field, a new address opening the new URL, the sidebar link.
3. **Delete.** The section, dialog, form and hook (`feat:`). Test first: the button only offers the
   dialog; a wrong name sends nothing and is shown at the field; the right name deletes and opens
   another workspace or the create screen; a `400` shows at the field; owner only.
4. **Transfer.** The section, dialog, option and hook (`feat:`). Test first: the candidates exclude
   the viewer, confirm is disabled until a choice, the request carries the `userId`, the page moves
   to the members page, a failure is an alert, owner only.
5. **Docs.** `ai/map.md` (cut elsewhere to stay under 12288 bytes), `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. No browser run by the agent; the controller opens the app at 390 px and
desktop width in both schemes.
