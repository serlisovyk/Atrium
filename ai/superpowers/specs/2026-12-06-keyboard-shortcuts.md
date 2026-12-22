# Keyboard shortcuts

Spec for MY-478: shortcuts for the sections of a workspace and a list of them. The open choices are
in the plan (`2026-12-06-keyboard-shortcuts.md`); this text follows its recommendations.

## Shortcuts

| Keys            | Does                         | Who                           |
| --------------- | ---------------------------- | ----------------------------- |
| `G` then `O`    | opens the workspace overview | everyone in a workspace       |
| `G` then `M`    | opens the members            | everyone in a workspace       |
| `G` then `S`    | opens the settings           | managers; nothing for others  |
| `G` then `L`    | opens the log                | managers; nothing for others  |
| `Ctrl+B` / `⌘B` | folds or unfolds the sidebar | wherever the sidebar is       |
| `?`             | opens the shortcuts dialog   | anywhere in the signed-in app |

The letters are physical keys (`event.code`): they work on the Ukrainian layout. `?` is the typed
character. The «soon» items, the account and the home screen have no keys.

## When they work

- A sequence: `G`, then the letter within one second. A wrong key or the timeout drops the `G`; that
  key does its usual thing.
- Not while the focus is in an input, a textarea, a select or editable content: the letters are
  typed.
- Not with `Ctrl`, `⌘` or `Alt` held (`Ctrl+B` excepted), and not on a key held down.
- Not while a dialog is open, the shortcuts dialog included.
- Not below `48rem`. Navigation only inside `workspaces/<slug>`.

## Hints

A sidebar link with keys shows them in its tooltip next to the name, on hover and keyboard focus, in
the folded and the unfolded sidebar; the keys are `<kbd>`. The link has no `aria-keyshortcuts` (a
space there means alternatives, not a sequence); the keys are listed in the dialog.

## The dialog

«Гарячі клавіші» / «Keyboard shortcuts», a modal dialog opened by `?` or by the item with the same
name in the header user menu (every width). Two groups, «Навігація» / «Navigation» and «Інтерфейс» /
«Interface»; each row is a name and its keys in `<kbd>`. A member does not see `G` `S` and `G` `L`.
On macOS `⌘` stands for `Ctrl`. `Esc` and the close button close it; the focus returns to where it
was.
