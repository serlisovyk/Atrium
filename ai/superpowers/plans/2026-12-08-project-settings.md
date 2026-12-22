# Project settings and guests

**Goal:** MY-495: the settings page of a project (rename, archive and restore, delete, guests), the
archived strip, the two error messages. Behavior: the spec of the same name. The API it builds on is
merged (MY-492, MY-493) and so is the project page it extends (MY-494).

## Author's decisions (2026-12-08, final)

- URL `/workspaces/<slug>/projects/<KEY>/settings`; entry is a gear button in the project page
  header (owner and admin), no sidebar item.
- Deleting is confirmed by typing the project **key**, as `deleteProjectRequestSchema` takes
  `{ key }`.
- One page with the sections «Загальне», «Гості», «Архів і видалення», like the workspace settings.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **Routes.** `projects/$key.tsx` becomes a layout (the loader and the not-found stay, the component
  is the `Outlet`); the project page moves to `projects/$key/index.tsx` and the settings are
  `projects/$key/settings.tsx`. The settings loader asks for the workspace through `loadWorkspace`
  (cached) and calls `requireWorkspaceManager`; `WorkspaceManagerGuard` also wraps the page, so a
  role that drops while it is open leaves it.
- **Feature `projects`** grows: service methods (`update`, `archive`, `restore`, `remove`,
  `listGuests`, `addGuest`, `removeGuest`), queries and mutations with `invalidates` / `removes` in
  `meta`, the key `API_QUERY_KEYS.projectGuests`, components `ProjectSettingsScreen`,
  `ProjectSettingsLink`, `ArchivedBanner`, the three sections and what they hold, hooks
  `useUpdateProject`, `useDeleteProject`, `useAddProjectGuest`.
- **Delete form** mirrors the workspace one: `deleteProjectRequestSchema` with `key` narrowed by
  `z.literal(key)`; the field label `projects.fields.confirmKey`.
- **Update form** is a `Form` over `updateProjectFormSchema` (the name and description fields of the
  create schema, the same trick as `createProjectFormSchema`).
- **Guests are not a form.** The options of a `select` are static in `FormFieldConfig`, and a row
  with an «Додати» button is clearer than a select plus a button; each row calls the mutation. The
  guests of the workspace come from `useMembersQuery` of `features/members` (now exported), filtered
  to the role `guest`.
- **Error messages.** `FORM_ERROR_KIND` gets `PROJECT_ARCHIVED` and `NOT_A_GUEST`, `toFormErrorKind`
  maps the codes, `errors.form.*` holds the text in both locales. `Form` shows them as any form
  alert; the guests list shows the kind with `FormError`, which `shared/forms` now exports with
  `toFormErrorKind`.
- **Audit labels** already exist in both locales; a `test:` commit pins them (covers existing code).
- **Sidebar and list** need no change: the sidebar already shows active projects only and the API
  already filters a guest's projects.

## Shared files

Locale files `uk` / `en`, `ROUTES`, `route-tree.gen.ts`, `ai/map/web.md`, `README.md` and the two
indexes: focused edits, expect trivial conflicts. `sidebar.tsx` is not touched. The project page
changes only by the gear button and the strip (MY-501 follows).

## Tasks

Commits on `my-495-project-settings`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Error messages.** Test first: `toFormErrorKind` and a `Form` showing the two messages
   (`feat:`).
3. **Settings, rename, archive, delete.** Test first: the page hidden from member and guest, the
   gear for the manager only, the form saves, archive and restore, delete asks for the key, the
   archived strip. Then routes, service, queries, hooks, components, locales (`feat:`).
4. **Guests.** Test first: list, add, remove, the empty hints, `NOT_A_GUEST`. Then the section
   (`feat:`).
5. **Audit text.** A test for the six project events in both languages (`test:`).
6. **Docs.** `README.md`, `ai/map/web.md`, the two indexes (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API as owner, admin, member and guest: the
gear, rename, archive (sidebar, strip, list), restore, delete with the wrong and the right key,
guests added and removed, the guest signing in and seeing only their project; desktop and 390 px,
keyboard and mouse, both themes.
