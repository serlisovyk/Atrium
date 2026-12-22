# Workspace shell

Spec for MY-419: the shell lives under `/w/<slug>`, a person without a workspace creates one, the
header switches between workspaces. The API is `2026-12-05-workspaces.md` and
`2026-12-05-workspace-by-slug.md`; the shell and the guards are `2026-12-05-protected-routes.md`.

## Addresses

| Address            | Shows                                                                     |
| ------------------ | ------------------------------------------------------------------------- |
| `/`                | opens a workspace (below), or «Створіть простір» when the person has none |
| `/w/<slug>`        | the overview of the workspace, with the sidebar                           |
| `/w/<slug>/<rest>` | the not-found page inside the shell, with the sidebar                     |
| any other address  | the not-found page inside the shell, without the sidebar                  |

- Every address above needs a session: the guard and the `redirect` parameter work as before.
- `/` opens the workspace the API names as last opened (`lastWorkspaceSlug`); if there is none, the
  first workspace of the list (the oldest membership); with no workspace the screen stays on `/`.
  The redirect replaces the history entry.
- Opening `/w/<slug>` asks the API for the workspace, which also remembers it as the last opened
  one. A workspace of someone else, one that does not exist and a malformed slug are the same page:
  the not-found page inside the shell, without the sidebar (its link «На головну» leads to `/`).
- A login and a registration open `/`, or the address from `redirect`.

## No workspace

`/` for a person without a workspace shows one `h1` «Створіть простір» / «Create your workspace» and
the create form: the field «Назва» / «Name» and the button «Створити» / «Create». The header is the
usual one; the sidebar is not shown, nor its menu button.

## Create a workspace

- The form takes only the name; the slug is made from it by the API. A custom slug comes with the
  workspace settings.
- The field errors are those of the name (required, too long). Any other failure is the form-level
  alert.
- A success opens `/w/<slug>` of the new workspace; the list of workspaces is refreshed.
- The same form is in a dialog (below). The dialog closes after a success.

## Switcher

- The header has a menu after the brand: a button with a workspace icon and the name of the open
  workspace (the name is hidden under 768 px). Its accessible name is «Простори» / «Workspaces».
- The menu lists the person's workspaces, the open one marked as checked, then «Створити простір» /
  «Create workspace». It works from the keyboard like the other header menus.
- Choosing a workspace opens `/w/<slug>`. Choosing «Створити простір» opens a modal dialog with the
  create form: a title, a close button, Escape closes it.
- Without an open workspace (the no-workspace screen, a not-found page) the button has no name next
  to the icon and the menu holds the list and the create item.

## Not in this change

The overview content (members, roles), the workspace settings and a custom slug, deleting or leaving
a workspace, the invite links.
