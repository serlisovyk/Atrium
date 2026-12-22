# Project header

**Goal:** MY-665. Behavior is in `../specs/2026-12-12-my-665-project-header.md`.

**Decisions:** `own-components-and-css-modules`, `react-markdown-single-renderer`.

## Author's answers (issue, 2026-12-12)

1. The archived banner stays a full-width strip under the header. The presence avatars go to the
   right, before the view switcher.
2. The ℹ popover is the Popover API placed by Floating UI, like `Menu`; the component lives in
   `features/projects`; the description goes through the shared markdown renderer.
3. At 390 px: row one is «Усі проєкти», the name, the key, ℹ; row two has the view switcher on the
   left and the gear and «Нова задача» on the right. No menu.

## Choices made in this plan

- **`ProjectDescription`** (`features/projects/components/project-description`) takes the
  description, renders nothing when it is empty, and otherwise a ghost icon button (`Info`,
  `aria-label` from `projects.descriptionButton`) plus a `popover="auto"` panel with `Markdown`. Its
  open state, placement and keys are the hook `useProjectDescription`, a trimmed twin of `useMenu`:
  a click toggles the popover and places it, the panel takes the focus when it opens, so the native
  light dismiss works and `Escape` hides it and gives the focus back to the button (the same
  explicit handler as `DateField`, because the jsdom stub has no native `Escape`).
- **`usePopoverPlacement` is exported from `@atrium/ui`** (the only change there): the web app must
  not reach into the package's source, and a second copy of the Floating UI code would break
  "written once". No new dependency.
- **Header markup:** `header` holds `.heading` (back link, `h1`, key badge, archive badge, ℹ) and
  `.actions` (presence, view switcher, `.tools` with the gear and «Нова задача»). The back link
  moves from above the header into the first row as a breadcrumb («Усі проєкти» then a CSS separator
  before the name).
- **Layout, mobile first:** `.header` is a wrapping flex row at the full width of the column;
  `.heading` (wrapping) takes the rest of the row, `.actions` has `margin-inline-start: auto`. Below
  48rem `.actions` is `flex-basis: 100%` with `justify-content: space-between`; `.tools` keeps to
  the right edge. The switcher, the gear and «Нова задача» do not fit one row at 390 px (240 + 54 +
  140 px in a 334 px column), so the gear and the button wrap to their own row, on the right (found
  in the browser; the issue assumed one row). The title is `--font-size-lg` below 48rem so that
  title, key and ℹ share the first row, and `overflow-wrap: break-word` replaces `anywhere` so a
  word breaks only when it cannot fit on a line alone. The back link and badges are
  `white-space: nowrap`.
- **Banner:** `ArchivedBanner` stretches over the column (`align-self` and `justify-self: stretch`).
- Locale key `projects.descriptionButton` in both locales: «Опис проєкту» / «Project description».

## Changes

- `packages/ui/src/index.ts`: export `usePopoverPlacement`.
- `features/projects`: `project-description` component, `use-project-description` hook, its props
  type, the open-state constant; `ProjectScreen` and its styles; `ArchivedBanner` styles; locales.
- Tests (`project-screen.spec.tsx`, test first): no ℹ for an empty description; ℹ opens the popover
  with the rendered description by click and by keyboard, `Escape` closes it and returns the focus;
  the order of the right-hand actions; the banner after the header.
- Docs: `ai/map/web/features.md` (the project page line), `ai/map/packages.md` (the hook is
  exported), the README indexes.

## Verification

Repo checks and the tests per package; in the browser project `WEB` of the demo data (and an
archived one, and one without a description) at desktop width and 390 px, keyboard and mouse, both
schemes.
