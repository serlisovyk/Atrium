# Dialog focus ring

**Goal:** MY-469: the focus ring of a field inside a `Dialog` is no longer clipped at the sides.
Visible padding, layout and the scroll of a long body stay as they are, so there is no spec: no
observable behavior changes.

**Decisions:** none new; the rule is a CSS detail of `Dialog`.

## Cause

`.body` of `Dialog` has `overflow-y: auto`, which makes `overflow-x` clip as well, at the edge of
the padding box. `.body` has no padding, so a ring drawn outside a full-width field
(`outline-offset` plus `outline`, `2 * --focus-ring-width`) falls outside it and is cut.

## Choices made in this plan

- **Fix.** `.body` gets `padding` of `calc(var(--focus-ring-width) * 2)` (the full extent of a ring:
  offset plus width) and the same negative `margin`. The content box and its position are unchanged,
  the clipping edge moves outward into the padding of `.dialog` (`--space-6`, far larger than the
  ring), so the ring fits on all four sides. Scroll is unchanged: `.body` is still the scroll
  container. No new token: the value derives from `--focus-ring-width`. Rejected: padding on `.body`
  with a smaller padding on `.dialog` (moves the scrollbar away from the dialog edge and changes the
  visible layout); `overflow-clip-margin` (applies only to `overflow: clip`, which cannot scroll);
  an inset ring inside fields (breaks the ring style shared by every control, `reset.css`, `button`,
  `select-field`).
- **Test.** jsdom has no layout, so the test follows the precedent of `styles/tokens.spec.ts`
  (MY-467): it reads `dialog.module.css` and asserts that the `.body` rule has the padding and the
  opposite margin, both derived from `--focus-ring-width`. It pins the cause (a scroll container
  without room for the ring). Rejected: a Playwright screenshot (the project keeps four or five
  scenarios, this is not one) and a manual check alone (leaves nothing that fails if the rule is
  lost). The controller also checks it in the browser.

## Other `overflow` containers (step 3 of the issue)

- `sidebar.module.css`: `overflow-y: auto` on `.sidebar`, which has `padding: var(--space-3)`,
  larger than the ring: not clipped.
- `menu`: its items use a ring with a negative offset (inside); the popover has no `overflow`.
- `header`, `user-menu`, `member-item`, `transfer-member-option`, `workspace-switcher`:
  `overflow: hidden` only on text spans with `text-overflow: ellipsis`, no field inside.
- `toast`, `visually-hidden`, `overflow-wrap` rules: not containers of controls.
- `transfer-member-option` and the confirm dialogs live inside `Dialog`, so the fix covers them.

Nothing else needs a change.

## Layout

- `packages/ui/src/components/dialog/dialog.module.css`: the `.body` rule.
- `packages/ui/src/components/dialog/dialog.spec.tsx` is a component test; the CSS test is a new
  `dialog-styles.spec.ts` next to it.
- Docs: this plan and its entry in the plans README.
