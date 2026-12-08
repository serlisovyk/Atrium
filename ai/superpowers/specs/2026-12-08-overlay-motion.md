# Overlay motion

Spec for MY-482: dialogs, menus, tooltips and the toast appear and disappear with a short animation.
The choices are in the plan (`2026-12-08-overlay-motion.md`).

## Opening and closing

- **Dialog:** the panel fades in and grows from a little smaller; its backdrop fades in. Closing runs
  the same backwards, and the dialog is gone from the screen and from the accessibility tree once it
  has finished.
- **Menu and tooltip:** the panel fades in and grows from a little smaller, out of the edge that
  faces its trigger: a panel below the trigger grows from its top edge, one above from its bottom
  edge, and so on, following where the panel was actually placed (a flip to the other side turns the
  direction around). Closing runs backwards.
- **Toast:** slides in from the bottom edge while it fades in, and slides back down while it fades
  out; it is gone from the page and from the accessibility tree once it has finished. A new message
  that arrives while it leaves brings it back.

## What does not change

- Focus and `Escape` work as before: the focus goes back to the opener the moment the dialog or the
  menu closes, not after the animation; the animation never holds the keyboard.
- Content, texts, sizes and colours do not change.
- With the system setting «reduce motion» every one of these changes is instant.
