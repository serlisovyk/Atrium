# Toast over an open dialog

Spec for MY-661: the toast stays usable while a modal dialog is open.

## Today

`ToastHost` sits in `BaseLayout`. A modal `<dialog>` (`showModal()`) makes everything outside it
inert, so a toast raised from inside a dialog is visible but cannot be hovered, focused or clicked:
no «Відкрити» link, no close button, and the hover and focus pause of its timer never fires.

## Behavior

- With a modal dialog open, the toast shows above it and its link and close button can be hovered,
  clicked and reached by `Tab` (after the controls of the dialog). Hover or focus on it keeps it
  open, as without a dialog.
- A new toast stands above the dialog and above a menu opened after the previous one.
- Showing the toast does not move the focus out of the dialog; `Escape` still closes the dialog,
  also when the focus is on the toast.
- With no dialog open the toast looks and works as before (bottom right, slides in and out).
- With nested dialogs the toast goes with the one opened last. When the dialog closes while a toast
  is on screen, the toast stays, and its timer starts again.
- Unchanged: `role="status"` and the announcement by a screen reader, the texts, the timing, the
  message and link replacing the previous ones.
