# Visual Style "Clarity" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the shell of MY-396 its visual identity: the "Clarity" direction the author picked on
2026-12-05 from three mockups (Geologica, teal accent, rounded raised panels, pill controls, icons).

**Architecture:** Only tokens, CSS Modules and a few presentational props change. `packages/ui` gets
the new tokens and component looks plus an optional `icon` on `EmptyState`; `apps/web` loads the
font, adds icons from `lucide-react` and restyles the shell. No behaviour changes except what is
listed.

**Tech Stack:** CSS custom properties with `light-dark()`, CSS Modules,
`@fontsource-variable/geologica` (OFL-1.1), `lucide-react` (ISC).

**Spec:** `ai/superpowers/specs/2026-12-04-account-and-workspaces-design.md`, slice 1 (UI base); the
look is decision `2026-12-05-visual-style-clarity`. Branch `my-396-7-visual-style`, stacked on
`my-396-6-router-and-shell`; this is task 7 of MY-396 (`2026-12-04-ui-base-and-shell.md` has 1–6).

## Global Constraints

- Every colour, size, radius, shadow and font comes from a token in
  `packages/ui/src/styles/tokens.css`; no literals in modules (`ai/rules/css.md`).
- Text contrast at least 4.5:1; focus rings, and boundaries that are a control's only cue, at least
  3:1, in both schemes.
- The layout works from 320 px; below `48rem` the header shows icon-only buttons with accessible
  names, from `48rem` icon plus label.
- Icons are decorative (`aria-hidden`), 1.75 stroke; the visible or accessible name stays the
  translated label. `packages/ui` does not depend on `lucide-react`.
- Fonts are self-hosted from the npm package: no request to a font CDN.

## Tokens (exact values, light / dark)

| Token                                                               | Light     | Dark      |
| ------------------------------------------------------------------- | --------- | --------- |
| `--color-surface` (page)                                            | `#f1f5f4` | `#0b1110` |
| `--color-surface-raised` (panels, menus)                            | `#fff`    | `#141c1b` |
| `--color-surface-sunken` (hover, badge, empty area)                 | `#e8efed` | `#1d2826` |
| `--color-text`                                                      | `#10201d` | `#e6efed` |
| `--color-text-muted`                                                | `#4f605c` | `#9fb1ad` |
| `--color-border` (control boundary, ≥3:1)                           | `#7d8f8b` | `#6c7f7b` |
| `--color-border-subtle` (new; panel edges)                          | `#dfe7e5` | `#24302e` |
| `--color-accent`                                                    | `#0f766e` | `#2dd4bf` |
| `--color-on-accent` (new)                                           | `#fff`    | `#06201c` |
| `--color-accent-soft` (new; active nav, checked item, open trigger) | `#d9f2ec` | `#103b35` |
| `--color-accent-text` (new; text on accent-soft, links)             | `#0b5a53` | `#86ebdc` |

Keep `--color-success` and `--color-danger`. Also:

- `--shadow-raised` (new):
  `0 1px 2px light-dark(rgb(16 32 29 / 6%), transparent), 0 4px 16px light-dark(rgb(16 32 29 / 5%), transparent)`
- `--shadow-popover`: `0 12px 32px light-dark(rgb(16 32 29 / 14%), rgb(0 0 0 / 55%))`
- radii: `--radius-sm: 0.625rem`, `--radius-md: 1rem`, `--radius-lg: 1.25rem` (new), `--radius-full`
- `--font-family-sans: 'Geologica Variable', system-ui, sans-serif`
- sizes: `--font-size-xs: 0.75rem` (new), `--font-size-sm: 0.875rem`, `--font-size-md: 0.9375rem`,
  `--font-size-lg: 1.0625rem` (new), `--font-size-xl: 1.875rem`
- weights: `--font-weight-regular: 400`, `--font-weight-medium: 500` (new),
  `--font-weight-bold: 600`
- `--letter-spacing-tight: -0.02em` (new); `--header-height: 4rem`; `--sidebar-width: 16rem`;
  `--control-height: 2.5rem`; `--icon-size: 1.25rem` (new); `--space-10: 2.5rem` (new)

## Review Focus

1. 320 px in English: the header must not overflow (icon-only buttons, brand ellipsis).
2. Dark scheme: every text and boundary still meets the contrast floor.
3. The open mobile sidebar is a raised rounded panel below the header and still closes as before.
4. A focused control shows the ring on every surface (page, panel, accent-soft).
5. The theme set to "dark" survives a reload with the new tokens (no light flash in dev).

---

### Task 7: Clarity look

**Files:** `packages/ui/src/styles/tokens.css`, `reset.css`, `button`, `badge`, `menu`
(`menu.module.css`, `menu-item-radio.tsx`), `empty-state` (`.tsx`, `.module.css`, test);
`apps/web/src/main.tsx`, `apps/web/package.json`, `features/preferences` (both menus, a shared
trigger unit if needed), `features/shell` (`app-shell`, `app-header`, `sidebar`, `overview-page`,
`not-found-page`, `constants.ts` if module icons live there); docs (`ai/map.md`, `ai/rules/css.md`,
decision index).

**Interfaces:** `EmptyState` gains `icon?: ReactNode`, rendered above the title inside a round
accent-soft badge, `aria-hidden` wrapper. Everything else keeps its props.

- [ ] **Step 1: Failing test.** In `empty-state.test.tsx`: `test('shows the icon it is given')`
      renders `<EmptyState title="x" icon={<svg data-testid="icon" />} />` and expects the icon in
      the document; `test('renders no icon wrapper without an icon')` expects none. Commit
      `test: cover the empty state icon`.
- [ ] **Step 2: Tokens and ui components.**
  - Tokens as the table.
  - Button: pill (`--radius-full`), `font-weight-medium`, default variant raised background,
    `--color-border-subtle` border and `--shadow-raised`; primary: accent background,
    `--color-on-accent` text, no shadow; ghost: transparent; `[aria-expanded='true']`: accent-soft
    background, accent-text colour; disabled: opacity only, colours unchanged; icon gap `--space-2`.
  - Badge: no border, sunken background, muted text, `--font-size-xs`, padding `0.125rem 0.5625rem`
    expressed with tokens or `calc` of tokens.
  - Menu panel: `--radius-md`, subtle border, `--shadow-popover`, padding `--space-2`; item height
    `--control-height`, `--radius-sm`; checked item accent-soft background, accent-text,
    `font-weight-medium`, and a check mark at the end drawn by an inline SVG inside
    `menu-item-radio.tsx` (`aria-hidden`), not a library icon.
  - EmptyState: sunken background, `--radius-md`, padding `--space-10`, the icon badge `4rem` round,
    accent-soft with accent-text icon, title `--font-size-lg` muted regular weight.
- [ ] **Step 3: Web.**
  - `pnpm --filter @atrium/web add @fontsource-variable/geologica lucide-react`; import
    `@fontsource-variable/geologica` in `main.tsx` before `@atrium/ui/styles.css`.
  - Shell desktop: header on the page surface, no border, height `--header-height`; brand is an
    inline SVG mark (a 30 px accent circle with an on-accent arch: two strokes and a dot, like the
    mockup) plus `APP_NAME` at `--font-size-lg`, bold. Below the header the sidebar and main are
    raised panels with `--radius-lg` and `--shadow-raised`, `--space-3` gap and page padding
    `0 --space-3 --space-3`; main padding `--space-8 --space-10`, a grid so the overview fills its
    height.
  - Sidebar items: pill, `--control-height`, icon then label, gap `--space-3`; icons `House`
    (overview), `ListChecks`, `CalendarDays`, `FileText`, `MessageSquare`; active item accent-soft,
    accent-text, medium weight; link hover sunken; "скоро" items muted with their Badge.
  - Mobile sidebar (popover): a raised panel with `--radius-lg`, `--shadow-popover`, inset
    `--space-3` from the screen edges below the header.
  - Header buttons: language `Globe`, theme `Monitor` / `Sun` / `Moon` by the current theme, menu
    `Menu`. Below `48rem` the label is hidden and the button stays named (`aria-label`, which `Menu`
    already sets for its trigger; add one to the menu button); from `48rem` icon plus label.
  - Overview: title `--font-size-xl`, bold, `--letter-spacing-tight`; `EmptyState` with the
    `LayoutGrid` icon filling the rest of the panel. Not-found link in `--color-accent-text`.
- [ ] **Step 4: Docs.** `ai/map.md` (the font and icon packages), `ai/rules/css.md` (the new token
      groups in one line, icons from `lucide-react` in `apps/web` only), the decision set to
      `accepted`.
- [ ] **Step 5: Verify.** `pnpm format:check`, `pnpm lint`, `pnpm lint:css`, `pnpm build`,
      `pnpm typecheck`, `pnpm test`: all exit 0. Commit `feat: give the shell the clarity look` and
      `docs: describe the clarity look`.
