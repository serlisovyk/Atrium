# Favourite projects in the sidebar

**Goal:** MY-601. The sidebar of a workspace gets the group «Обране» and a star per project row;
behavior is in `specs/2026-12-18-my-601-favourite-projects.md`. The API and `packages/shared` are
not changed.

**Decisions:** none new; it follows `hooks-return-ispending`, `events-invalidate-the-cache` and
`own-components-and-css-modules`.

## Author's answers (issue, 2026-12-18)

1. A favourite is not duplicated: it moves into «Обране» and leaves the general list.
2. The group is always expanded and does not count toward the «first 7» of the general rows
   (MY-656).

## Choices of this plan (not in the issue, stated for review)

- **Membership comes from `isSaved` of the projects list**, which is per workspace, so a saved
  project of another workspace cannot get in, and the optimistic flip needs only a patch of that
  list. **Order comes from the saved list** (earliest saved first; unknown last), so the group
  follows the order of saving without the list endpoint carrying it.
- **Phone:** the sidebar has no project menu, and a menu with one item is empty weight; the star
  sits at the end of the row and is shown always on a device without hover. The issue's «в меню
  проекта» is read as «not hover-only».
- **Collapsed:** favourites are compact key links with a tooltip; today the collapsed sidebar shows
  no project row at all.

## Design

- **`features/saved`**
  - `useSaveProjectMutation(slug, key)` also patches the projects list: `onMutate` cancels
    `API_QUERY_KEYS.projects(slug)`, keeps it in the context and sets `isSaved` of the project
    (`patchProjectListSaved`, a new util); `onError` restores it. Without this the group would wait
    for the refetch.
  - `SaveButton` takes an optional `className`, so the sidebar can position it; `SaveButton` and
    `useSetProjectSaved` are exported from the feature.
- **`app/layout`**
  - `splitFavouriteProjects(projects, savedItems)` in `utils`: returns `{ favourites, others }`
    (`favourites` the saved ones, ordered by their place in the saved list, oldest first, unknown
    last; `others` keep the list order).
  - `SidebarProjects` reads `useProjectGroups(slug)` and `useSavedQuery()`, splits the active
    projects, shows `SidebarFavourites` (the label and the rows; not folded) above the general rows
    (`getVisibleProjects(others, openKey)`; fold hides them), and renders the favourites as
    `SidebarFavouriteKey` links when collapsed.
  - `SidebarProjectLink` gets the star (`SaveButton` over `useSetProjectSaved`) and its CSS: the
    star is positioned at the end of the row, hidden until `:hover` / `:focus-within`, always shown
    under `@media (hover: none)`.
  - New `SidebarFavourites` (a labelled sub-list) and `SidebarFavouriteKey` (the compact collapsed
    link with `Tooltip`).
- **Texts:** `shell.projects.favourites` in `uk` and `en`.
- **Test stubs:** `stubProjectsApi` already takes `isSaved`; the sidebar tests pair it with
  `createSavedApi` through `stubSavedAlongside`.
- **Docs:** the sidebar line of `ai/map/web/features/shell.md`; the feature line of `README.md` if
  it names the sidebar.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the optimistic patch of the projects list in `useSaveProjectMutation` (+ test).
3. `feat:` `splitFavouriteProjects`, the group «Обране», the star in the rows, the collapsed
   favourites, the texts (+ tests).
4. `docs:` the map and the README line.

## Tests (written first, seen red)

- `patchProjectListSaved` and the mutation: pressing the star patches the projects list before the
  answer, a failure restores it.
- `splitFavouriteProjects`: the saved ones are split off in saving order, unknown last, the rest
  keep their order.
- `Sidebar` over the stubs: a saved project is in the group «Обране» and not among the general rows;
  unstarring returns it; a saved item of another workspace puts nothing in the group; an archived
  favourite is not shown; the group stays when «Проєкти» is folded and does not count toward the
  seven; no group without a favourite; the star presses `PUT` and moves the row at once; a failed
  press moves it back with the toast; collapsed shows the favourites first as named links; a failed
  saved list keeps the group in the list order.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand on a throwaway API with the demo seed, two workspaces: star and unstar from the sidebar
  and from the project page, reload, collapse the sidebar, fold «Проєкти»; desktop and 390 px,
  keyboard and mouse, light and dark.
