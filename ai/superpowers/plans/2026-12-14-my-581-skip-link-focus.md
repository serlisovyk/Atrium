# Skip link and focus on a page change

**Goal:** MY-581. Behavior: the spec of the same name. Web app only: no change to `apps/api` or
`packages/shared`. Follows MY-580 (tab titles, merged).

## Author's decisions (2026-12-14)

- A new page is announced by moving the focus to its `h1` (`tabIndex={-1}`): the screen reader reads
  the heading. No separate `role="status"` region. A page without an `h1` gets the focus on
  `<main>`.
- The focus moves with `preventScroll: true`; scrolling, including the restoration on «back», stays
  with the router. On the first load the focus does not move.
- A change of the query string only, and a task dialog opening or closing over the board, do not
  move the focus; it works with `defaultViewTransition` and with the focus return after `TaskDialog`
  closes.

## How it is built

- **Moment.** A hook `useFocusPageOnNavigate` (`app/hooks`), mounted in the root route next to
  `useReloadOnPreloadError`, subscribes to the router event `onRendered` (the router's own scroll
  restoration uses the same event): it fires after the React commit of the new location, also inside
  a view transition, with `fromLocation`, `toLocation` and `pathChanged`. It does nothing when
  `fromLocation` is missing (the first load), `pathChanged` is false, or `isTaskDialogChange` is
  true.
- **`isTaskDialogChange(change)`** (`app/utils`): the task-dialog test now inline in
  `getPageTransitionTypes` (`TASK_DIALOG_PATH_PATTERN` on the from or the to path), taken out so the
  transition and the focus share one answer; `getPageTransitionTypes` calls it.
- **`focusPage()`** (`app/utils`): finds `<main>` by `MAIN_CONTENT_ID`, takes its first `h1` (or
  `<main>`), sets `tabIndex = -1` on a heading and calls `focus({ preventScroll: true })`. `h1`
  elements are rendered by many pages, so `tabIndex` is set here once, not in every page.
- **Skip link.** A component `SkipLink` (`app/layout/components/skip-link`, text
  `shell.skipToContent`, both locales) with its own CSS module: hidden off the viewport and shown on
  `:focus-visible` at the top left over the header (`--layer` token if one fits). A click handler
  calls `preventDefault` and focuses `<main>` by id, so the router never sees a hash change.
  `BaseLayout` and `AuthLayout` render it first and give their `<main>` `id={MAIN_CONTENT_ID}` and
  `tabIndex={-1}`; in `AuthLayout` the `<main>` is the content block only, so the skip link also
  passes the language and theme menus.
- **Constant.** `MAIN_CONTENT_ID` in `app/constants` (used by the layout and the util).

## Tests (written first, seen red)

- `skip-link` / layout specs: the first Tab focuses the skip link; Enter focuses `<main>` and the
  address does not change; the same on `/login` (`AuthLayout`).
- `use-focus-page-on-navigate.spec.tsx` over `renderRoute`: a move to another path focuses the new
  `h1`; a page without an `h1` focuses `<main>`; the first load leaves the focus on `body`; a
  query-only change and a task-dialog open and close leave the focus where it was; the focus call
  uses `preventScroll`.
- `is-task-dialog-change` unit spec; the existing `get-page-transition-types` spec stays green.

## Files touched

- new: `app/layout/components/skip-link/`, `app/hooks/use-focus-page-on-navigate/`,
  `app/utils/focus-page/`, `app/utils/is-task-dialog-change/`,
  `app/constants/main-content.constants.ts`, `app/types` (the change type is reused).
- edited: `base-layout.tsx`, `auth-layout.tsx`, `__root.tsx`, `get-page-transition-types.ts`, the
  `uk` and `en` locales (`shell.skipToContent`), the specs of the two layouts.

## Docs (own `docs:` commit after the code)

- `ai/map/web/app.md`: a line on the skip link and the focus on a page change; `folders.md` if a
  folder line changes.
- `ai/rules/react/components.md`: the rule on the focus at a page change and the skip link, in the
  accessibility section.
- `README.md`: a feature line only if one fits.

## Verification

The six checks of `AGENTS.md`, then the browser (desktop and 390 px, keyboard and mouse, light and
dark): the skip link on the base and the auth layout, the focus after a sidebar link, «back» to a
scrolled board, a task dialog opening and closing.
