# Dialog sizes

Spec for MY-658: the width and the height of a `Dialog` of `@atrium/ui`.

## Today

One width for every dialog (28rem). Forms in it feel cramped, the task dialog and the create-task
dialog most of all.

## Behavior

- `Dialog` takes an optional `size`: `narrow`, `medium` (the default) or `wide`. `ConfirmDialog` is
  always `narrow`.
- **Widths:** narrow 28rem, medium 36rem, wide 60rem. On a screen narrower than the width plus the
  page margin the dialog takes the screen width minus that margin, so on a phone (390 px) every size
  is almost full width, as before.
- **Height:**
  - Narrow and medium grow with their content up to the window height minus the page margin; past
    that the body scrolls inside the dialog.
  - Wide always takes the window height minus the same margin (almost the whole screen); the body
    scrolls inside it.
  - In every size the header (title and the close button) stays in place while the body scrolls.
- The chosen size is written on the `<dialog>` as `data-size`.
- **Unchanged:** the focus on the first control of the body, `Escape`, the close button, the focus
  returning to the opener, the fade and scale on entry and exit (`@starting-style`), and
  `prefers-reduced-motion` (through the tokens).
