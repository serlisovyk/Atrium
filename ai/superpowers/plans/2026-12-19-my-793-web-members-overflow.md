# Web: the shell header overflows at 1024 px

**Goal:** MY-793. The «Учасники» page of a workspace with 33 members gets a horizontal scroll at 1024 px
(document 1097 px wide against a 1009 px viewport). Done when the page has none at 1024 px and 390 px,
for any number of members and any name length.

## Reproduction (on `main`, own API and throwaway Postgres and Redis)

A workspace with 33 members, one with a 90-character name and a 100-character email. At 1024 px the
elements right of the viewport are the header's `HeaderActions` (`left 176`, `width 923`, right edge
1098), the user's `ButtonLink` and its name. The member list and the page body do not overflow. The same
scroll is there on `/workspaces/<slug>/projects` (1066 px) with no members at all: the cause is the app
shell header, not the `members` feature and not the number of members. 390 px has no overflow.

## Cause

`HeaderFrame` is a flex row; `HeaderActions` is `flex: none`. From `48rem` (a `@media` on the viewport)
every header button shows its label: search with the `Ctrl+K` keys (169 px), help (123), language (102),
theme (98), accessibility (154), the user's name (175), 923 px in all, next to the workspace switcher
(128 px, its name up to `12rem`). At 1024 px the header is 985 px wide (the shell grid is 256 + 717
px and the header spans it), so the row needs about 1090 px. The labels have no room from 48rem up to
about 1100 px, and a `@media` on the viewport cannot see the real width of the header, which also
changes with the text size (`rem`).

## Decision

Show the labels when the header itself is wide enough, not when the viewport passes `48rem`: a
`@container header (width >= 75rem)` (the header is already `container-type: inline-size`, the rule
`ai/rules/css.md` asks for a layout that follows the text size). Below that the header buttons are
icon-only (each has an `aria-label` already), so every width from 768 px to 1200 px fits with the
longest names. The other `48rem` rules of the header (the gap, the padding, the grid area) stay.
The change is in the files that own those labels: `header-frame`'s children `help-link`,
`search-button` (its label and keys get classes), `menu-trigger`, `accessibility-button` and
`user-link` (the name). The names of the user and of the workspace are capped at `8rem` (below). `packages/ui` is
not touched. The member page has no change of its own: it is checked after the header fix and
fixed in its own module only if it still overflows.

The language, theme and accessibility buttons are shared with the sign-in pages (`AuthLayout`),
which have no header container: an unnamed `@container` query would find none and the labels would
never show there. The header is a container named `header` (`75rem`), `AuthLayout` a container named
`auth` (the page width) where the labels show from `48rem`, as before; `menu-trigger` and
`accessibility-button` carry both queries, the header-only labels name `header` too. The help
page uses `HeaderFrame`, so it follows the header.

With both names at their `12rem` cap (a 50-character user name and a 40-character workspace name) the
row still needs about 1275 px with the labels on, 34 px more than a 1280 px viewport gives the header
(the cap itself works: the names are flex items, so `display: inline` is blockified). Raising the
threshold would hide the labels at 1280 px, a common width, so the cap of both names (`user-link`,
`workspace-switcher`) drops to `8rem`: 128 px less, the row needs about 1150 px at the `75rem` threshold.
The full name stays in the `aria-label` and the menu.

## Test

None before the code: jsdom has no layout and does not evaluate `@container`, so a test could only
assert a class name, which proves nothing about the width. Only the browser check proves it
(the measurements above, repeated after the fix at 390, 768, 1024, 1280 px, both schemes).

## Verification

- Browser: no horizontal scroll at 1024 px and 390 px (and 768, 1280) on «Учасники» with 33 members, a
  long name and a long email; the header buttons and «Запросити» are usable with the keyboard and the
  mouse, in the light and the dark scheme.
- `pnpm verify` once, last.
