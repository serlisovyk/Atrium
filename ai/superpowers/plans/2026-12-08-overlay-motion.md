# Overlay motion

**Goal:** MY-482: an animated open and close of `Dialog`, `Menu`, `Tooltip` and the toast, built on
the motion tokens of MY-481. Behavior: the spec of the same name.

**Decisions:** none new for `ai/decisions/`: the choices follow `ai/rules/css.md` and the overlay
record in `own-components-and-css-modules` (native `<dialog>`, Popover API, Floating UI).

## Author's decisions

Answers from the issue, final.

1. **CSS only:** `@starting-style` and `transition-behavior: allow-discrete`, no JS timers. Fade and
   scale from 0.96; the toast slides in from the bottom.
2. **Menu and tooltip** animate from the side where Floating UI placed them, through
   `data-placement`.

Other choices, taken without a question:

- **How it works.** A closed `<dialog>` or popover is `display: none` from the user-agent sheet. The
  module sets the closed look (`opacity: 0`, `scale: var(--scale-enter)`) on the base rule and the
  open look on `[open]` / `:popover-open`, with `@starting-style` for the first frame. The base rule
  lists `display` and `overlay` with `allow-discrete` next to the animated properties, so the
  browser keeps the element displayed and in the top layer until the exit has finished, then removes
  it (and its accessibility node). The dialog's own `display: grid` stays inside `[open]` only: a
  `display` on the base rule would keep a closed dialog on screen.
- **Native close is untouched.** `close()`, `Escape` and `hidePopover()` still run at once, so the
  focus goes back immediately; only the painting is deferred.
- **Durations:** the dialog, its backdrop and the toast use `--duration-base`; the menu and the
  tooltip, small and frequent, `--duration-state`; all with `--ease-standard`. Under `reduce` the
  tokens are `0ms`, so nothing moves and no `reduce` block is added.
- **`scale`, not `transform`:** the individual `scale` property cannot clash with a transform that
  Floating UI or a later rule may set.
- **`data-placement`.** `placePopover` already has the resolved placement from `computePosition`; it
  writes it to the popover as `data-placement` with the position. The menu and the tooltip set
  `transform-origin` from `[data-placement^='top']` and the other sides. It is the one attribute
  Floating UI sets by convention, not a mirror of a native state.
- **The toast leaves the same way (the author's yes, 2026-12-08).** `ToastHost` keeps the last
  message in state and renders the toast with `isOpen={message !== null}`. A closed `Toast` carries
  the native `hidden` attribute, which the module styles (`&[hidden]`: `display: none`,
  `opacity: 0`, `translate: 0 var(--space-6)`) with `display` in its `transition` as
  `allow-discrete`. The toast calls `onExited` on `transitionend`, or at once when `hasTransition`
  is false, and the host then drops the message. The auto-close timer runs only while open and
  starts again on a reopen.
- **The dialog body stays until the exit ends.** `Dialog` used to unmount its body the moment it
  closed, so the panel shrank to its header while it faded (seen in the browser). `useDialog` now
  keeps the body while the exit transition runs and drops it on `transitionend` of the dialog (an
  event, not a timer); when nothing animates (`reduce`, tests) the computed `transition-duration` is
  0 and the body goes at once on the `close` event, as before. A reopen during the exit keeps it.

## Shared files

- `ai/map/packages.md`, `ai/rules/css.md`, the two `README.md` indexes of `ai/superpowers/`.
- `tokens.css`: one token, `--scale-enter` (0.96), next to the durations.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Placement attribute.** Test first: `placePopover` sets `data-placement` to the placement
   Floating UI resolved. Then the code (`feat:`).
3. **Overlay animation.** Test first, in `motion.spec.ts`: the dialog, menu, tooltip modules animate
   `opacity` and `scale` through the tokens, with `display` and `overlay` `allow-discrete`, an
   `@starting-style` for the open state; the toast has an `@starting-style`; a closed dialog sets no
   `display` outside `[open]`; the menu and the tooltip have a `transform-origin` per side; a closed
   dialog is not in the accessibility tree. Then the CSS of the four modules (`feat:`).
4. **Dialog body.** Test first: the body stays after close while a transition is declared and goes
   on `transitionend`; it goes at once without one; a reopen during the exit keeps it. Then
   `useDialog` and `hasTransition` (`feat:`).
5. **Toast exit.** Test first: a closed `Toast` is `hidden`, starts no timer, reports `onExited` on
   `transitionend` or at once without a transition; `ToastHost` keeps the message until then and
   shows a message that arrives during the exit; the module has the `[hidden]` exit look. Then
   `Toast`, `useAutoClose`, `ToastHost` and the CSS (`feat:`).
6. **Docs.** `ai/map/packages.md`, `ai/rules/css.md` (`docs:`).

## Verification

The checks of `AGENTS.md`; by hand in the browser: the invite and the create-workspace dialogs, the
header menus, a sidebar tooltip in the collapsed sidebar, a toast; desktop and 390 px, light and
dark, keyboard (`Escape`, focus return) and mouse; «reduce motion» emulated.
