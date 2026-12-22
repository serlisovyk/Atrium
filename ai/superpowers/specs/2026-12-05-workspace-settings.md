# Workspace settings

Spec for MY-421: the settings page of a workspace. The routes it calls are those of
`2026-12-05-workspace-delete-transfer.md` and `PATCH /api/v1/workspaces/:slug`. The web app only
hides what a role cannot do; the API still answers `403`.

## Page, `/w/<slug>/settings`

- Owner and admin see it. For a member or a guest, opened by URL, the page is the "not found" screen
  of the workspace, as for any address the app does not have; the sidebar does not offer it to them
  either.
- `h1` "Налаштування" and sections, each under an `h2`.

## Name and address (owner, admin)

- A form with the fields "Назва" and "Адреса" (the slug), holding the current values, and a
  "Зберегти" button.
- The name is trimmed, 1 to 100 characters; the address is 3 to 48 lowercase letters, digits and
  hyphens. An invalid value is shown at its field and nothing is sent.
- A taken address (`409` `SLUG_TAKEN`) is shown at the "Адреса" field; any other failure is an alert
  of the form.
- After a save the page shows the new name (header, switcher and summary included). When the address
  changed, the browser moves to `/w/<new-slug>/settings`, replacing the old entry in the history.

## Ownership transfer (owner)

- A section "Передача власності" with a button "Передати власність". It opens a dialog with the
  other members as a radio group (avatar, name, email); nobody is chosen at first and the confirm
  button is disabled until someone is. While the list loads there is a spinner, a failed request
  shows an alert and a retry button, and a workspace without other members says there is nobody to
  choose.
- Confirming sends the choice. On success the dialog closes and the page opens the members page,
  where the chosen member is now the owner and the former owner an admin. A failed request is an
  alert in the dialog.

## Deleting (owner)

- A section "Видалення простору" with a button "Видалити простір". It opens a dialog that says the
  workspace and its data go for good and asks to type its name. The "Видалити" button is the only
  way to send it.
- A name that differs from the stored one is shown at the field and nothing is sent; the dialog also
  shows a `400` `{ name: INVALID }` of the server at the field.
- On success the person goes to `/`, which opens another workspace they belong to, or the "Створіть
  простір" screen when there is none. Closing the dialog changes nothing and clears what was typed.

## Sidebar

"Налаштування" is a link to this page for owner and admin; "Журнал" stays a "скоро" item.

## Not in this change

The audit log, restoring a deleted workspace, a notice or toast after a save.
