# Project header

Spec for MY-665: the header of the project page (`features/projects`, `ProjectScreen`). Web only, no
API or shared change.

## Behavior

- **Left:** the link «Усі проєкти», the name of the project (the page `h1`), its key and, in an
  archived project, the «Архів» badge; after them the ℹ button, only when the description is not
  empty.
- **Right, in this order:** the avatars of the others in the project (`ProjectPresence`, as before:
  nothing while the viewer is alone), the view switcher («Дошка / Список / Беклог»), the settings
  gear (owner and admin) and «Нова задача» (not in an archive, not for a guest). The description is
  no longer a paragraph under the header: the board or the list starts right under it.
- **ℹ** has the accessible name «Опис проєкту» and `aria-expanded`. A click, Enter or Space opens a
  popover with the description rendered by the shared markdown renderer (no raw HTML) next to the
  button; a second click, a click outside or `Escape` closes it, and `Escape` returns the focus to
  the button. The description is still edited in the project settings.
- **Archived project:** the banner «Архів, тільки читання» is a strip over the full width right
  under the header.
- **At 390 px** nothing breaks inside a word. The first row holds «Усі проєкти», the name, the key
  and ℹ (the title is smaller than on a wide screen; a name that does not fit moves with the key and
  ℹ to a row of its own, whole). The view switcher (with the avatars) is the next row on the left;
  the gear and «Нова задача» stand on the right, on the same row when they fit and on a row of their
  own when they do not (the two-option switcher alone is 240 px of the 334 px column). On a wide
  screen the actions share the row with the title, pushed to the right edge; when the content column
  is too narrow for that they drop to a row of their own, still on the right.
