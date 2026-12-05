# Account Page

Spec for MY-429: the `/account` screen and the language and theme that follow the account from
device to device. The wider behavior is in `2026-12-04-account-and-workspaces-design.md` ("Account
page"); the endpoints are in `2026-12-05-account-settings.md`. Change password and log out
everywhere are in `2026-12-05-account-security.md`.

## The screen

`/account` needs a session: without one the visitor goes to the login with the address to return to,
like every protected route. It shows the app header (the language, theme and user menus) and no
sidebar; the sidebar belongs to the workspace shell. The user menu has a link to the screen. One `h1`,
a link back to the overview, two sections.

- **Profile.** An avatar with the initials and the colour of the user id, the email as plain text, and
  a form with one field, the name, and a Save button.
  - Loading: a spinner. A failed load: an error message with a Retry button, never a blank section.
  - A blank name stops at the field with `REQUIRED` and sends nothing; a name over 100 characters
    `TOO_LONG`. An error of the server for the name lands on the field the same way.
  - A saved name replaces the name in the header at once; the field keeps what was saved.
- **Language and theme.** The two menus of the header (language, theme), with one line saying that
  the choice is kept on the account and applies on every device.

## Language and theme follow the account

- Before login nothing changes: the browser's language and the system theme apply, a choice made on
  the login screen is kept in the browser only.
- When a session opens (a login, a registration, or a page load restored by the refresh cookie), the
  `language` and `theme` of the account replace the ones in the browser: the interface switches, the
  theme applies, and both are written to the browser storage, so the next anonymous visit looks the
  same.
- With a session, a choice in the header menus or in the section is applied at once and saved: the
  browser keeps it and `PATCH /api/v1/account` carries the one field that changed. Without a session,
  only the browser keeps it, as before.
- A failed save changes nothing on screen: the local choice stays and is not rolled back, no error is
  shown, and the next login brings back the account's value.
- A registration brings the account defaults (`uk`, `system`); the choice made on the registration
  screen before it is not carried over.
