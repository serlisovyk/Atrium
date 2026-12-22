# Projects in the web app

**Goal:** MY-494: projects in the sidebar, the list, the create dialog and the project page, `G P`.
Behavior: the spec of the same name. The API it builds on is merged (MY-491, MY-492, MY-493).

## Author's decisions (2026-12-08, final)

- `G P` opens the list, added to the shared shortcut registry.
- The sidebar lists every active project; the section scrolls with the sidebar, no cap.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **Feature `projects`** in `apps/web` with the usual shape: `projects-service`, `queries`
  (`useProjectsQuery`, `useProjectQuery`, `useCreateProjectMutation`), `components`, `hooks`,
  `constants`, `schemas`, `types`, `utils` (`loadProject`), `testing`. Keys:
  `API_QUERY_KEYS.projects(slug)` and `.project(slug, key)`, children of the workspace key;
  `ROUTES.PROJECTS`, `ROUTES.PROJECT`, `API_ROUTES.projects`, `API_ROUTES.project`.
- **The sidebar section lives in `app/layout`** (`SidebarProjects`, `SidebarProjectLink`), reading
  the list through `useProjectsQuery` of the feature: the layer order lets `app` use `features`. The
  «Tasks · soon» item leaves `MODULES` and its locale key goes with it.
- **Flat rows.** The project links are sibling `li` of the sidebar list with an inset, not a nested
  list: `SidebarLink` owns its `li`, and one list keeps the sidebar tests and the scroll simple.
- **Collapsed.** Only the section icon (tooltip with name and keys); no per-project icons, a key of
  five letters does not fit the 4 rem rail. Rejected: key pills with tooltips.
- **The key suggestion belongs to `shared/forms`**, since a feature never renders its own inputs
  inside a form and never calls `useForm`: `FormFieldConfig` gets `normalize` (applied as the user
  types) and `suggestFrom` (`{ name, derive }`: follow another field while this one is not dirty).
  Both run in the change handler of the registration inside `useFormController`, not in an effect.
  Rejected: a `watch` plus `useEffect` (an effect that watches state, `react.md`); a feature-side
  form (`react.md`, "Forms").
- **The form schema** is `createProjectFormSchema` of the feature, built from the fields of
  `createProjectRequestSchema` with the default removed from `description`, because `Form` takes a
  schema whose input and output types are equal. `copyStatusesFrom` is not a field.
- **Description** is a single-line text field: no multi-line field exists, and adding one is a new
  `packages/ui` component for an optional line. Reported to the author as a decision.
- **After creating**, the hook navigates to the new project (as creating a workspace opens it).
- **Not found.** `loadProject` turns `404` and `400` (a malformed key) into `notFound()`, like
  `loadWorkspace`; the route renders `NotFoundPage`.
- **Create button.** `CreateProjectButton` is a button with its dialog, shown only to
  `MANAGER_ROLES`, like `InviteButton`.
- `project_created` text and icon already exist in both locales and in `AUDIT_EVENT_ICONS`: a
  `test:` commit covers the text, proven by breaking the key.

## Shared files

`ai/superpowers/plans/README.md`, `ai/superpowers/specs/README.md`, `ai/map/web.md`, `README.md`:
one line each; expect a trivial conflict with the branches merged around this one. `packages/ui` is
not touched.

## Tasks

Commits on `my-494-projects-web`; each one with its tests (written first, seen red), the suite
green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Form fields.** Test first in `form.spec.tsx`: a field with `normalize` upper-cases while
   typing; a field with `suggestFrom` follows the source until typed in, and follows again once
   emptied (`feat:`).
3. **Project data and page.** Test first: the service (paths, schema), `loadProject`, the project
   page (name, key, archived badge, description, empty state, not found for an unknown and a
   malformed key). Then `ROUTES`, `API_ROUTES`, keys, the feature and the route files (`feat:`). The
   back link «Усі проєкти» waits for the list route and arrives with task 4.
4. **List and create.** Test first: the list (active, «Архів», empty for a manager and for a member,
   error with retry), no create button for a member, the dialog (suggestion, KEY_TAKEN at the key,
   success opens the project). Then the screen, the dialog, the form and the locales (`feat:`).
5. **Sidebar and `G P`.** Test first: the sidebar shows the active projects under «Проєкти», none on
   the collapsed rail, the current project is marked, the error with retry; the shortcut and the
   list of shortcuts include `G P`. Then the section, `SHORTCUTS`, the locales (`feat:`).
6. **Audit text.** A test for `project_created` in both languages (`test:`, covers existing code).
7. **Docs.** `README.md`, `ai/map/web.md`, the two indexes (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API: the section expanded and collapsed,
the list with active and archived projects, the empty state, the dialog as the owner, no button for
a member, the key error at the field, the project page, an unknown key, `G P`; desktop and 390 px,
keyboard and mouse, both themes.
