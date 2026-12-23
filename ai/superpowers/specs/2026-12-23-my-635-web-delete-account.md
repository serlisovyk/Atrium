# MY-635: deletion of the account in the security section

## The block

The last block of `/account/security`, «Видалити акаунт»: what goes (the account and the workspaces
where the person is alone, with everything in them), what stays (tasks and comments in shared
workspaces, signed «Видалений користувач»), a danger button. A server admin sees the texts and an
explanation that the email must leave the server admins first, without the button.

## The dialog

- A password field; the submit is disabled until something is typed and while it runs.
- A wrong password is an error at the field.
- A network or server error is an alert in the dialog; the typed password stays.
- `409 OWNS_WORKSPACES`: the alert says to transfer the ownership or delete the workspace, and the
  workspaces of `details` are listed, each a link to its settings. No toast.
- `409 CANNOT_DELETE_SERVER_ADMIN`: its own text in the alert.
- Escape and the close button close it; the focus returns to the button of the block.

## After success

`/login` with the status «Акаунт видалено»; the session, the cache and the stored drafts are gone as
after logout; the socket is closed; no logout and no refresh request. Other open tabs of the person
go to the login with the toast of an ended session.

## A person who is gone

Everywhere a person is shown: the name «Видалений користувач» / "Deleted user"; where there is an
avatar, a grey one with a person icon and no initials. A notification about a due date has no actor
and names nobody.

## Texts

Ukrainian and English, the two new error codes included; the help («Перші кроки») says how to delete
an account; the privacy page says what a deletion removes and keeps.
