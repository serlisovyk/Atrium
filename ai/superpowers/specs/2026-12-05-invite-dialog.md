# Invite dialog

Spec for MY-424: how an owner or an admin hands out an invite link. The routes are those of
`2026-12-05-invite-links.md`; the role rules those of `2026-12-04-account-and-workspaces-design.md`.
The web app only hides what a role cannot do; the API still answers `403`.

## Who sees it

- Owner and admin see a "Запросити" button next to the heading of the members page and in the
  "Учасники" block of the overview, and the "Активні запрошення" section under the members. Member
  and guest see none of them and no request for the invites is sent.

## The dialog

- "Запросити" opens a dialog with a role, a validity and a use limit, and a "Створити" button.
- Role: the owner chooses admin, member or guest, an admin only member or guest (the roles the
  viewer may hand out). Default "Учасник". Validity: 1, 7 (default) or 30 days. Limit: "Одноразове"
  (default) or "Необмежене".
- "Створити" sends the choice. While it runs the button is disabled with a spinner; a failure shows
  a form-level alert and the dialog stays.
- On success the form is replaced by the full link `<origin>/invite/<token>` in a read-only field, a
  "Скопіювати" button and a note that the link is shown once. "Скопіювати" puts the link on the
  clipboard and says "Скопійовано" (a status); a clipboard refusal shows an alert. "Готово" closes
  the dialog.
- Closing the dialog drops the link for good; opening it again shows an empty form.

## Active invites

- A list of the active invites, newest first as the API sends them: the role, the expiry date, the
  uses ("Використань: 0 з 1", or "Використань: 2 (без ліміту)") and the author. No link: it is not
  recoverable.
- Each row has a "Відкликати" button; it opens a confirmation, confirming revokes the link and
  refreshes the list, closing it changes nothing. A failed revoke shows an alert and leaves the
  list.
- While the list loads there is a spinner; empty says there are no active invites; a failed request
  shows an alert with a retry button.

## Not in this change

The `/invite/<token>` page that accepts a link (MY-425), editing an invite, sending a link by email.
