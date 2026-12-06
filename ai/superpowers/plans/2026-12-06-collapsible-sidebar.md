# Collapsible sidebar

**Goal:** MY-472: on desktop the sidebar folds to icons and back with a button at its bottom or
`Ctrl+B` (`⌘B`), the state survives a reload, the layout follows without a jump. Behavior: the spec
of the same name. The mobile drawer (below `48rem`) does not change.

**Decisions:** `queries-layer-and-api-query-keys` is not touched; the store follows the theme store
(`features/preferences/theme-store`), the only persisted UI state today.

## Author's decisions

The recommended answers were accepted:

1. **Two desktop states, expanded and icons.** A hidden state was dropped: one button, one key, one
   boolean in the store.
2. **A `Tooltip` in `packages/ui`**: a `popover="manual"` element shown on hover and focus of its
   trigger, placed with `placePopover` (Floating UI, already used by `Menu`). The Popover API puts it
   in the top layer, so the `overflow` of the sidebar does not clip it. Its API leaves room for a
   later keyboard-shortcut hint: an optional secondary text `hint` shown after the label (nothing
   about shortcuts is built now). Native `title` was rejected (no tooltip on keyboard focus), CSS
   anchor positioning too (not in Firefox).
3. **Zustand `persist` in `app/layout/sidebar-store`**, shaped like the theme store, key
   `atrium.sidebar`. There is no separate UI-settings layer: `preferences` is the theme store and
   the server-side account preferences.
4. **No workspace avatar or mark** in the collapsed sidebar (the header shows the name).
5. **`Ctrl+B` / `⌘B` is ignored below `48rem`** (`DESKTOP_QUERY`); the drawer is not collapsible.

## Layout

- `shared/utils/local-storage/`: `safeStorage` (a Zustand `StateStorage` over `storage` and a zod
  string schema) moves here from the theme store, which now imports it: two persisted stores must not
  carry two copies.
- `app/layout/sidebar-store/`: `useSidebarStore` (`isCollapsed`, `toggle`), persisted under
  `atrium.sidebar` (`SIDEBAR_STORAGE_KEY` in `layout/constants`), a broken stored value means
  expanded. Selector hooks `useIsSidebarCollapsed`, `useToggleSidebar` in `layout/hooks/`.
- `app/layout/hooks/use-sidebar-shortcut/`: a `keydown` listener on `window`: `Ctrl+B` or `⌘B`
  toggles unless the target is an input, a textarea, a select or editable content, or the viewport is
  narrow.
- `app/layout/components/sidebar-toggle/`: the button at the bottom of the sidebar (`aria-expanded`,
  `aria-controls`, `shell.sidebar.collapse` / `shell.sidebar.expand`), hidden on mobile by CSS.
- `Sidebar`, `SidebarLink`, `SidebarSoonItem`: `data-collapsed` drives the CSS; the label and the
  soon badge are visually hidden when collapsed (the accessible name stays), and each item is wrapped
  by `Tooltip`, enabled only while collapsed.
- `base-layout.module.css`: the grid column goes from `--sidebar-width` to a new
  `--sidebar-collapsed-width` token with a transition of `grid-template-columns`, off under
  `prefers-reduced-motion`. `BaseLayout` sets `data-sidebar-collapsed`. The header is not changed.
- `packages/ui/src/components/tooltip/`, its export, `usePopoverPlacement` moves from `menu/hooks` to
  `packages/ui/src/hooks/` and takes the position options (`placePopover` too); locale keys in `uk`
  and `en`.
- `ai/map/web.md`, `ai/map/packages.md`; a decision record is not needed (the choices follow existing
  patterns).

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Tooltip.** Test first, in `packages/ui`: shown on hover and focus, hidden on leave, blur and
   Escape, never shown when disabled, shows the optional hint (`feat:`).
3. **Sidebar store.** Test first: toggles, is saved, is read after a reload, a broken stored value
   falls back to expanded (`feat:`).
4. **Collapse.** Test first: the button toggles with the right label and `aria-expanded`, `Ctrl+B`
   toggles, `Ctrl+B` in an input or on a narrow viewport does nothing, icon links keep their
   accessible name, the tooltip shows on focus, the state is read after a reload (`feat:`).
5. **Docs.** The map and the README if its structure line changes (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the «Готово когда» cases in a browser: desktop and
390 px, keyboard and mouse, the light and the dark scheme, reduced motion.
