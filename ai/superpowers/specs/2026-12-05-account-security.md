# Account Security Sections

Spec for MY-430: change the password and log out everywhere on `/account`. The wider behavior is in
`2026-12-04-account-and-workspaces-design.md` ("Account page"); the endpoints are in
`2026-12-05-password-change.md`; the screen is `2026-12-05-account-page.md`.

## Password

A section "Пароль" under "Мова й тема": a form with the current password, the new one and the new one
again, and a Save button.

- Each field is a password field with a show and hide control; the autofill hints are
  `current-password` and `new-password`.
- A blank field stops at the field with `REQUIRED`; a new password shorter than the minimum `TOO_SHORT`
  or longer than the maximum `TOO_LONG`; a repeat that differs from the new password `MISMATCH`
  ("Паролі не збігаються"). Nothing is sent while a field is wrong.
- The API's `WRONG_PASSWORD` lands on the current password field. `429` shows the form-level "too many
  attempts" alert.
- On success the three fields are cleared and a status line says the password was changed and the other
  devices were logged out. The visitor stays signed in on this device: no reload, no login screen, the
  access token and the cookie are not touched.

## Sessions

A section "Сеанси" with a short line and a button "Вийти на всіх пристроях".

- The button opens a confirmation dialog: the question, a confirm button and "Скасувати". Cancel or the
  close button closes it and sends nothing.
- Confirm calls `POST /api/v1/account/logout-all`, ends the session of this tab like a logout (token,
  user and cached data dropped) and shows the login screen.
- A failed request leaves the dialog open and the session intact, with an alert saying something went
  wrong; the confirm button can be pressed again.
