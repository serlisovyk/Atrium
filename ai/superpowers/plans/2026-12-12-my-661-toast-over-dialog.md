# Toast over an open dialog

**Goal:** MY-661. Behavior is in `../specs/2026-12-12-my-661-toast-over-dialog.md`. No change to the
API, to `packages/shared` or to `@atrium/ui`. Decisions: `shared-toast-store`,
`own-components-and-css-modules`; new: `toast-lives-in-the-open-dialog`.

## Author's answers (issue, 2026-12-12)

- The toast host is `popover="manual"`; every new toast calls `showPopover()` again so it stands in
  the top layer above the dialog.
- First step: check in a browser that such a popover is interactive over a modal dialog. If it is
  not, the host moves by a portal into the open dialog.
- One test for both ways: the link and the close button of the toast can be clicked and focused with
  a modal dialog open; without a dialog everything is as before.

## Check made first (Chromium, a throwaway page, not committed)

A modal `<dialog>` opened with `showModal()`, then a `popover="manual"` element with a link and a
button shown with `showPopover()`. It is drawn above the dialog, but it is **not interactive**:
`elementFromPoint` over the link and the button returns the dialog (the backdrop), clicks reach
nothing, `focus()` on the button leaves the focus where it was, no `mouseenter`. A popover outside
the dialog is inert like the rest of the page, whatever its place in the top layer. So the fallback
of the author applies: the host goes into the open dialog.

## Choices made in this plan

- **Portal plus popover.** A popover that is a descendant of the open dialog is not inert, and
  `showPopover()` still lifts it into the top layer: it is not clipped by the dialog's scale,
  overflow or grid, and it stands above the dialog and above a menu (a menu opened earlier is a
  popover shown earlier). So `ToastHost` keeps the `popover="manual"` of the author's first answer
  and, when a modal dialog is open, renders into it through `createPortal`.
- **Finding the dialog.** `useModalDialog` in `app/layout/hooks`: the last opened `dialog[open]`,
  kept up to date by a `MutationObserver` on the `open` attribute and on added or removed nodes (a
  native dialog has no open event). The order of opening is remembered, so with nested dialogs the
  toast goes with the topmost.
- **Raising it.** An effect on message, link and dialog calls `hidePopover()` then `showPopover()`;
  both are no-ops in the state they ask for, so no state check is needed.
- **Closed state.** `.host` takes `display: flex` only on `:popover-open`, and resets the popover
  user-agent styles (margin, padding, border, background, overflow).
- **Moving between containers remounts the toast** (a React portal), so its timer and its entry
  animation restart when a dialog opens or closes under it. Accepted: moving the node by hand would
  hide it from React.
- **Left out:** an `id` in the store to raise a repeat of the same message and link (a visible
  repeat is the same toast).
- **Decision record** `toast-lives-in-the-open-dialog`: a standing convention where an obvious
  alternative (a plain popover) was tried and does not work.

## Tasks

1. `useModalDialog`. Tests first: no dialog gives `null`; an opened dialog is returned, a closed one
   is not; with two open the last opened wins and the previous returns when it closes; a removed
   open dialog is dropped.
2. `ToastHost`: popover host, portal, raise. Tests first (with the real `Dialog` of `@atrium/ui`
   open): the toast is inside the dialog and shown as a popover; its link and close button are
   clickable and focusable; hover and focus keep it past its timer; `Escape` closes the dialog; it
   moves into a dialog opened later and back out when it closes; a new message calls `showPopover()`
   again; without a dialog it is in the layout and works as before; `role="status"` is kept. jsdom
   has no inertness, so the tests assert the place in the tree and the popover state; the inertness
   itself is checked in the browser.
3. Docs: `packages.md`/`web` map lines of the toast host, the decision record with its README index
   lines.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): in a task dialog start the timer while it runs on another task, the toast «Записано …
· Відкрити» appears above the dialog, the link clicks and takes `Tab`, hover and focus keep it, the
close button works, `Escape` closes the dialog; a toast with no dialog.
