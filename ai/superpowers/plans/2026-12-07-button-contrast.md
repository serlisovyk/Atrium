# Button contrast and neutral selected states

**Goal:** MY-480: white text on the primary button, and a neutral background for selected and
hovered states, so orange stays a marker (an icon, a check mark, a border) and is never text on an
orange tint.

**Spec:** none. No behavior changes, only colours; the tests pin the contrast pairs of the new
tokens.

**Decisions:** `2026-12-06-visual-style-black-white-orange` says "text on the fill is `#0a0a0a`".
The author's answers below reverse that line, so the docs commit adds a dated record that restates
what stays in force and marks the old one `superseded`.

## The author's answers (2026-12-07, final)

- Primary button: white text on dark orange `#c2410c` in both themes (5.18:1); hover and pressed
  `#b03608` (6.22:1). The bright `--color-accent` stays for accents (logo, spinner, borders), not
  for button fills.
- Selected and hovered states: a neutral background (`--color-surface-sunken`), the normal text
  colour; only the marker stays orange.
- Active sidebar link: neutral background and an orange icon, no strip; the same when collapsed.

## Choices made in this plan

- **Token names.** The fill is no longer `--color-accent`, so `--color-on-accent` (white) would sit
  on a colour it does not pass on (2.6:1). New tokens: `--color-primary`, `--color-primary-hover`,
  `--color-on-primary` (`#fff`); `--color-on-accent` is removed (only the button used it).
  Alternative: keep `--color-on-accent` white; rejected, it names a pair that fails the contrast
  rule.
- **Same value in both themes**, so `light-dark(#c2410c, #c2410c)` per the one-declaration-per-token
  rule in `css.md`.
- **Pressed = hover.** One darker value for `:hover` and `:active`; a third shade is not worth a
  token.
- **Sidebar link:** the icon is `--color-accent-text`, the label keeps `inherit` colour and gains
  the medium weight; the background is `--color-surface-sunken`, as on hover. The collapsed link is
  the same rule (the label is hidden, the icon stays orange). No strip: the author's last answer.
  The `.icon` rule moves above `.item`, so the nested `.item[aria-current] .icon` does not trip
  Stylelint's `no-descending-specificity`.
- **Menu and header button:** `aria-checked` item: sunken background, medium weight, the check mark
  `--color-accent-text`. `aria-expanded` icon button: sunken background, text colour inherited.
- **The other `--color-accent-soft` places** (item 5 of the issue):
  - `transfer-member-option` is a selected state: the background becomes sunken, the orange border
    stays as the marker.
  - `empty-state` icon and `audit-event-icon`: a decorative icon on a tint, not a state: unchanged.
  - `spinner`: the track of a progress ring: unchanged.
  - the text link in `reset.css` is `--color-accent-text` on the page, not on an orange tint:
    unchanged.

## Files

- `packages/ui/src/styles/tokens.css`, `tokens.spec.ts`; `components/button/button.module.css`,
  `components/menu/menu.module.css`.
- `apps/web`: `sidebar-link.module.css` (styles only: MY-488 edits the tooltip in `sidebar-link.tsx`
  and its tests, so a conflict is possible only if it touches this CSS file),
  `transfer-member-option.module.css`.
- Not touched: `base-layout.module.css` and the scroll root (MY-486). MY-481 and MY-482 build on the
  button and menu styles after this one.
- Docs: decision record, `ai/rules/css.md`, `ai/map/packages.md` if the token list changes (it does
  not list tokens), the index of plans and decisions.

## Tasks

Commits on `my-480-button-contrast`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Primary button.** Test first in `tokens.spec.ts`: `on-primary` on `primary` and on
   `primary-hover` is at least 4.5:1 in both schemes; the old "text on the accent fill" test goes
   away, so it fails for the missing tokens. Then the tokens and the button CSS (`feat:`).
3. **Neutral selected states.** Menu, header icon button, sidebar link, transfer option: CSS only,
   so no unit test can pin it; the browser check is the test. The neutral pairs are already covered
   (`text` and `accent-text` on `surface-sunken`) (`feat:`).
4. **Docs.** Decision record, `css.md`, indexes (`docs:`).

## Verification

The checks of `AGENTS.md`. In the browser, desktop and 390 px, both schemes, keyboard and mouse:
primary buttons (rest, hover, focus), the theme and language menus, the active sidebar link expanded
and collapsed, the workspace switcher icon button, the transfer-owner dialog if reachable.
