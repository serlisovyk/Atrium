# The toast goes into the open modal dialog

Date: 2026-12-12 · Status: accepted

## Context

A modal `<dialog>` makes the rest of the page inert. The toast host of `BaseLayout` was then visible
but could not be hovered, focused or clicked (the task link, the close button, the pause of its
timer). The first idea was to make the host a `popover="manual"` and show it again after the dialog.
Tried in Chromium: it is drawn above the dialog, but it stays inert, because the top layer sets the
order of drawing, not of interaction.

## Decision

- `ToastHost` is a `popover="manual"`; each new toast calls `hidePopover()` and `showPopover()` so
  it is in the top layer above the dialog and above any menu.
- While a modal dialog is open, the host is rendered into it by a portal (`useModalDialog` finds the
  last opened one); with none open it stays in `BaseLayout`.

## Consequences

- The popover inside the dialog is not inert, and the top layer keeps it from being clipped by the
  dialog.
- Opening or closing a dialog under a toast remounts it: its timer and entry animation restart.
- Any new always-on-top element that must stay interactive over a modal dialog follows the same way.
- Rejected: a plain popover outside the dialog (inert); a `z-index` (cannot rise above the top
  layer); one host per dialog (a second source of toasts and of the live region).
