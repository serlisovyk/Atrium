# Keyboard shortcuts

**Goal:** MY-478: one registry of keyboard shortcuts in `apps/web`, read by the key handler, the
sidebar tooltips and a «Keyboard shortcuts» dialog. `G` then a letter goes to a section of the open
workspace, `?` opens the dialog, `Ctrl+B` (MY-472) moves into the registry. Behavior: the spec of
the same name.

**Decisions:** none new. `Ctrl+B` and `isEditableTarget` come from MY-472
(`2026-12-06-collapsible-sidebar.md`).

## Author's decisions

The recommended answers were accepted. The alternatives that were rejected are named in each.

1. **The letters.** `G` `O` overview, `G` `M` members, `G` `S` settings, `G` `L` log (the issue's
   set; the first letter of the English name, as in Linear and GitHub). Rejected: `G` `P` for
   people, `G` `A` for audit. All letters are matched by `event.code` (`KeyG`, `KeyO`, ...), so they
   work on the Ukrainian layout; the dialog shows the Latin letter printed on the key.
2. **Where the registry lives.** A new area `app/shortcuts/`: `constants/` (the list), `hooks/`
   (`useShortcuts`, the handler; `useShortcutKeys`, the keys of one id for the tooltips),
   `components/` (`ShortcutsDialog`, `ShortcutKeys` with `<kbd>`), `shortcuts-store/` (a Zustand
   store with `isDialogOpen`, like the sidebar store). `Sidebar`, `Header` and `BaseLayout` already
   live in `app/`, so no layer rule bends. `features/auth` must not import `app`, so `Header` passes
   the menu item as a child of `UserMenu` (a new `children` slot, as `MembersOverview` takes
   `actions`). `use-sidebar-shortcut` and `SIDEBAR_SHORTCUT_CODE` are removed: `Ctrl+B` becomes a
   row. Rejected: `shared/shortcuts/` (features could import it, but the rows act on the sidebar
   store and the router, which belong to `app`); a list per feature merged at runtime (more
   machinery than six rows need).
3. **How «a dialog is open» is detected.** At keydown time,
   `document.querySelector('dialog[open]') !== null` (a util `hasOpenDialog` in
   `app/shortcuts/utils`). It covers `Dialog`, `ConfirmDialog` and ours with no registration, and
   `showModal()` makes the page inert, so this is the real condition. Rejected: a counter in a store
   that every dialog increments (touches `packages/ui` and every user);
   `event.target.closest('dialog')` (misses a focus that is outside the dialog). While the shortcuts
   dialog is open, `?` does nothing.
4. **macOS detection.** A util `isMacPlatform` in `shared/utils`:
   `navigator.userAgentData?.platform ?? navigator.platform` tested with `/mac/i`, read at render
   (it never changes). It only decides the label (`⌘` or `Ctrl`); the handler already accepts either
   `ctrlKey` or `metaKey`. Rejected: the `userAgent` string (an iPad reports a Mac); always show
   `Ctrl/⌘`.
5. **The `?` key.** Match `event.key === '?'`, not a code: on the Ukrainian layout `?` is `Shift+7`,
   so `Shift+Slash` by code would not open it for someone who types `?` (the character is what the
   user means). The letters stay on `event.code`. Rejected: `Shift+Slash` by code (consistent with
   the letters, but the key a Ukrainian user presses for `?` does nothing).
6. **Tooltip in the expanded sidebar.** An item with a shortcut keeps its tooltip always on (name
   and keys), as the issue asks for both states; items without keys (the «soon» ones) stay as now,
   tooltip only when collapsed. `Tooltip.hint` of `packages/ui` becomes a `ReactNode` (it is a
   `string` now) so it can hold `<kbd>`. Rejected: in the expanded sidebar show the keys inline at
   the row end and keep the tooltip for the collapsed state only (more visible, a busier sidebar).
7. **Narrow viewport.** Every shortcut is ignored below `48rem` (`DESKTOP_QUERY`), as `Ctrl+B` is
   today and as the issue says a phone has no keys; the user-menu item stays on every width.
   Rejected: only `Ctrl+B` is desktop-only (a tablet with a keyboard keeps `G` `O`).

Other choices, taken without a question:

- **The row.** `{ id, steps, labelKey, group, action }`. A step is `{ code, withMod? }` (`withMod`
  is `Ctrl` or `⌘`) or `{ key }` for `?`; a sequence has two steps, a combination one. `group` is
  `navigation` or `interface` (the dialog's groups). `action` is
  `{ kind: 'navigate', route, managerOnly }`, `{ kind: 'toggleSidebar' }` or
  `{ kind: 'openShortcuts' }`. A new key is one new row.
- **The sequence.** A ref in the handler hook holds the time of the pending `G`; the second key
  counts only within `SEQUENCE_TIMEOUT_MS` (1000), compared with `Date.now()` (so a test can move
  the clock), no timer to clean up. Any other key drops it. A key that is not part of a shortcut is
  never `preventDefault`ed.
- **Managers only.** A `managerOnly` row is skipped for a member (the role of the open workspace and
  `MANAGER_ROLES`, as the sidebar does); the dialog lists the rows the viewer can use.
- **Where.** Navigation rows work only inside `workspaces/<slug>`. `Ctrl+B` works where the sidebar
  exists, as now. `?` works anywhere in the signed-in shell.
- **Ignored when:** the target is editable (`isEditableTarget`), `Ctrl`/`⌘`/`Alt` is held (except a
  row's own `Ctrl`/`⌘`), `event.repeat`, a dialog is open, the viewport is narrow.
- **Toggle events.** The dialog is rendered outside the sidebar `<nav popover>` and no new
  `onToggle` is added; the `event.target !== event.currentTarget` guard of `useSidebar` stays.
- **Accessibility.** Keys are `<kbd>` in the dialog and the tooltips; the keys are listed in the
  shortcuts dialog. There is no `aria-keyshortcuts`: in ARIA a space separates alternatives, so
  `G O` would read as «G or O», not as a sequence (the author dropped it).

## Layout

- `app/shortcuts/`: as in choice 2; locale keys `shortcuts.*` in `uk` and `en` (title, groups, one
  label per row, the menu item).
- `app/layout/components/sidebar-link/`, `sidebar/`: the keys from the registry in `Tooltip.hint`;
  `header/`: the menu item and the dialog. The `BaseLayout` grid and CSS are not touched (MY-473
  owns them).
- `packages/ui`: the type of `Tooltip.hint` only.
- `shared/utils/is-mac-platform/`.
- Docs: `README.md` (features), `ai/map/web.md`, this plan and the spec with their indexes.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Tooltip hint.** Test first, in `packages/ui`: a hint that is an element renders; `hint` is a
   `ReactNode` (`feat:`).
3. **Registry, handler and dialog.** Test first: every sequence goes to its screen, a member's `G`
   `S` does nothing, a second key after one second does nothing, keys are ignored in an input, with
   `Ctrl`, with a dialog open and on a narrow viewport; `?` and the user-menu item open the dialog,
   which lists `Ctrl+B` and hides `G` `S` from a member; `Ctrl+B` still toggles (`feat:`).
4. **Hints.** Test first: the tooltip shows name and keys in `<kbd>`, expanded or collapsed, the
   link has no `aria-keyshortcuts`, a «soon» item has no keys (`feat:`).
5. **Docs.** `README.md`, the map (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the «Готово когда» cases in a browser: desktop and
390 px, the Ukrainian layout, the light and the dark scheme.
