# Card border

**Goal:** MY-540: the overview cards show their edge in the dark scheme. `Card` sits on the content
column (`--color-surface-raised`) and is itself `--color-surface-raised`; the dark `--shadow-raised`
is `transparent`, so nothing separates them.

**Spec:** none. Only the look changes; markup, roles and behavior stay.

**Decisions:** none new. `visual-style-white-on-dark-orange` already calls `--color-border-subtle`
"the soft grey of cards and panels"; this applies it to `Card`.

## The author's answer (2026-12-08, final)

A border in `--color-border-subtle` on `Card` in both themes; the shadow stays in the light theme.
Nothing is left to decide in this plan.

## Choices made in this plan

- **CSS.** `.card` gets `border: var(--border-width) solid var(--color-border-subtle)`. The shadow
  and the background stay as they are. `box-sizing` is `border-box` in the reset, so the card keeps
  its outer size and its content moves in by one border width.
- **Contrast.** Measured against the card surface (`--color-surface-raised`): dark `#262626` on
  `#121212` is 1.24:1, light `#cfcfcb` on `#fff` is 1.56:1. The 3:1 floor of `ai/rules/css.md` is
  for a boundary that is a control's only cue; a card is not a control (its heading and content
  carry the meaning), so the soft border is allowed, as on the dialog, toast and menu. It is not a
  new pair, so no tokens test is added. Rule text in `css.md` stays true; no change.
- **Test.** The bug is "the card has no edge where the shadow is gone". The test reads
  `card.module.css` (the pattern of `motion.spec.ts`: jsdom does not apply CSS modules) and asserts
  `.card` declares a border from `--border-width` and `--color-border-subtle`. Red against the
  current CSS.
- **Other places.** `Card` is used by `MembersOverview`, `RecentEvents`, `InvitesOverview` (the
  overview). `AuthCard` already has this border. `WorkspaceSummary` is its own block (MY-479 left it
  off `Card`) with the same surface and shadow, so it had the same bug; the author agreed to the
  same border on it in this task, tested by `workspace-summary.css.spec.ts` (the pattern of the
  layout CSS specs).

## Files

- `packages/ui/src/components/card/card.module.css`, `card.spec.tsx`;
  `apps/web/src/features/workspaces/components/workspace-summary/` (`workspace-summary.module.css`,
  `workspace-summary.css.spec.ts`).
- Docs: this plan and its index entry.

## Tasks

Commits on `my-540-card-border`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Border.** Test first: `.card` and `.summary` declare the subtle border; red. Then the CSS
   (`fix:`).

## Verification

The checks of `AGENTS.md`. In the browser, desktop and 390 px, both schemes: the overview shows the
edge of all three cards and the workspace summary in dark, the light theme looks as before plus a
faint border.
