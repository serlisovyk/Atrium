# Search palette (Ctrl+K)

**Goal:** MY-609. A palette over `GET /api/v1/workspaces/:slug/search`, opened with `Ctrl+K` / `⌘K`.
The behavior is in `specs/2026-12-16-my-609-search-palette.md`.

**Decisions:** none new. It follows `queries-layer-and-api-query-keys` (service, queries, keys in
`API_QUERY_KEYS`), `tanstack-query-for-server-state` and `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-16)

1. The empty field shows the tasks opened last, from `localStorage` under `atrium.recent.<userId>`,
   at most 8, removed on sign-out like the drafts; the key is a line on the privacy page and in
   `ai/rules/security/`.
2. No `/search` page: the palette is enough.
3. No group of comments yet (MY-608 adds it); the palette is built so a new group is added without
   rework.

## Design

- **`features/search`**: `search-service` (`GET`, the `AbortSignal` of the query goes to axios),
  `queries` (`useSearchQuery`: key `API_QUERY_KEYS.search(slug, searchTerm)` under the workspace,
  `enabled` from 2 characters, `keepPreviousData`), `search-store` (Zustand: the palette is open;
  named hooks `useIsSearchOpen`, `useOpenSearch`, `useCloseSearch`), the components and
  `useSearchPalette`. `SearchPalette` is mounted by `BaseLayout` next to `ShortcutsHost`; it renders
  nothing without an open workspace. The body of the dialog is unmounted on close, so the text and
  the active row reset by themselves.
- **Groups without rework:** the list is `SearchGroup[]` (`id`, `labelKey`, `items`), an item is a
  union on `kind` (`task`, `project`, `recent`). `toSearchGroups` builds the groups from the answer,
  `toRecentGroups` from the history; `SearchItemRow` is a `switch` on `kind` and `getSearchTarget`
  maps an item to a route. A comment group is one more builder, one more `kind` and one more row
  component; the flat list of rows (arrow keys, `aria-activedescendant`) is derived from the groups.
- **Debounce:** `useDebouncedValue` in the feature (a timer in an effect, 200 ms,
  `SEARCH_DELAY_MS`); the query follows the debounced text, the one-character hint and the empty
  field follow the typed one. The cancel is TanStack's: a key change aborts the previous request
  through the signal.
- **Recent tasks:** `shared/recent-tasks` (zod schema of the stored list, `readRecentTasks`,
  `recordRecentTask`, `removeAllRecentTasks`), because `closeSession` of `features/auth` clears it
  next to `removeAllDrafts` and `shared` is the place both `auth` and `search` may import.
  `useRecordRecentTask` in `features/tasks` records on the task dialog.
- **Key:** `openSearch` in `SHORTCUTS` (`KeyK` with the modifier), a global action: `useShortcuts`
  handles it before the checks for a field and an open dialog. `getShortcutVisibility` mutes it
  outside a workspace.
- **Header button:** `SearchButton` in `app/layout/components` (it needs `ShortcutKeys` of
  `shortcuts` and `useOpenSearch` of `search`, which `shortcuts` itself imports, so a feature cannot
  own it without a cycle).
- **`Dialog`** of `@atrium/ui` gets `placement` (`center` by default, `top`): the palette sits at
  the top. A section in the showcase.
- **Narrow header:** the extra icon overflows the header on a phone, so below 48rem the header has
  no search button and the mobile menu gets `SidebarSearchItem` (first item, closes the panel and
  opens the palette); both follow `useIsDesktop`.
- **Reopening:** the store counts openings and the body of the palette is keyed by the count, so
  each opening starts empty even when the dialog has not finished its exit.
- **Texts:** `search.*` in both locales, `shortcuts.actions.openSearch`; the help text of the
  shortcuts says the key works in fields too; the privacy page gets the `atrium.recent.<user>` line
  and a new «updated» date.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` `placement` of `Dialog` with its test and a showcase section.
3. `feat:` `shared/recent-tasks`, the clean-up on sign-out, the privacy line (the privacy test names
   every key).
4. `feat:` `useRecordRecentTask` on the task dialog.
5. `feat:` the search service, the key and the route, `useSearchQuery` with its debounce.
6. `feat:` the palette: store, groups, rows, states, keyboard, texts, `BaseLayout` mount, with the
   component spec.
7. `feat:` the `openSearch` shortcut and the header `SearchButton`, with the specs.
8. `docs:` README, the maps, the security rule, the help text, the index lines.

## Tests (written first, seen red)

- `Dialog`: `placement="top"` sets `data-placement`.
- `recent-tasks`: the key per user, newest first, a repeat moves to the top, the cap of 8, a changed
  title, a broken value, the removal of every user's key; `closeSession` removes them.
- `useRecordRecentTask` through the task dialog: opening a task writes it.
- `searchService`: path, `q` and `limit`, the abort signal, a bad answer. `useSearchQuery`: disabled
  below 2 characters, keeps the old rows while a new text loads. `toSearchGroups` and
  `toRecentGroups`: groups only with rows, the flat list.
- `SearchPalette` (component, over `renderRoute`): `Ctrl+K` opens it; typing asks after the pause
  and not before; the states (hint, loading, empty, error with a retry, rows with marks, recent);
  arrows wrap, `Enter` opens a task and a project, a click does; `Esc` closes and the focus returns;
  the recent group from storage; another workspace's recents are not shown.
- Shortcuts: the key opens the palette in a field and over a dialog, does nothing outside a
  workspace, is listed and muted.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand on the demo seed against a throwaway API (own ports and containers): `Ctrl+K`, `WEB-12`,
  `Enter`; a word of a description; the empty field after opening some tasks; the error state with
  the API stopped; desktop and 390 px, keyboard and mouse, light and dark.
