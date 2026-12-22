# Projects in the sidebar: fold and first seven

**Goal:** MY-656. Behavior is in `../specs/2026-12-12-my-656-sidebar-projects.md`. Web only:
`app/layout`, the two locale files. No change to the API, `packages/shared` or `packages/ui`.

**Decisions:** `queries-layer-and-api-query-keys` (the list comes through `useProjectGroups`,
unchanged).

## Author's answers (2026-12-12, final)

- The folded state lives in `useSidebarStore`, next to `isCollapsed`, with the same persistence and
  `mergeStoredSidebar`; no separate storage key. An old stored value without the field still loads.
- The open project beyond the seventh is an eighth row after the first seven; the first seven do not
  change.

## Choices made in this plan

- **Store:** `isProjectsCollapsed` and `toggleProjects` on `SidebarState`; `storedSidebarSchema`
  reads the new field with `.catch(false)`, so a missing or malformed field means expanded and never
  drops the stored `isCollapsed`.
- **Cut:** a pure `getVisibleProjects(projects, openKey)` in `app/layout/utils/` returns the first
  `SIDEBAR_PROJECTS_LIMIT` (7) projects plus the open one when it is further, with a unit test.
- **Open key:** `useParams({ strict: false })` of TanStack Router, the `key` param, read in
  `SidebarProjects`.
- **Fold button:** a new `SidebarProjectsToggle` component. `SidebarLink` gets an optional `action`
  slot rendered inside its `li` (the row is `position: relative`, the button sits at the inline
  end), so the link keeps its shortcut tooltip and `aria-current`.
- **«Показати всі (N)»:** a link row in the style of `SidebarProjectLink`, to `ROUTES.PROJECTS`.

## Tasks (commits)

1. `docs:` spec and plan (this commit).
2. `feat:` the store field and the schema, tests first (old value, bad value, toggle, persist).
3. `feat:` the cut to seven with the open project, the «Показати всі» link, tests first
   (`getVisibleProjects` spec, the sidebar spec).
4. `feat:` the fold button, its texts and CSS, tests first (hides the rows, `aria-expanded`,
   remembered after a remount, absent when the sidebar is collapsed).
5. `docs:` the sidebar line of `ai/map/web/features.md`, the plans and specs indexes.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): a workspace with more than seven projects, a project beyond the seventh open, fold
and reload, the icon-only sidebar, the mobile panel.
