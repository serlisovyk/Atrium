# Reset page

Spec for MY-434: the page `/reset/<token>`, where whoever holds a reset link sets a new password. The
endpoints are in `2026-12-05-password-reset-links.md`; the card, the form and the field errors follow
`2026-12-05-auth-screens.md`. Why there is a link and not an email: decision `no-email-links-instead`.

## The route

`/reset/<token>` is a guest route, next to `/login` and `/register`: no header, no sidebar, the same
centered card, the language and theme menus in the corner. A signed-in visitor who opens it is sent to
`/`, as on the other guest routes: to use a link they log out first. The token stays in the address
only; the page never shows it and sends it to no other host.

## States of the screen

The page asks `GET /api/v1/password-reset/<token>` first. The card always has the name Atrium and one
`h1`.

| State    | When                                                     | Shown                                                          |
| -------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| Checking | the check is running                                     | the title and a spinner named "Checking the link"              |
| Form     | the check answered `200`                                 | the title, the form below, a link to the login screen          |
| Invalid  | the check or the reset answered `404`                    | the shared invalid-link page (below)                           |
| Failed   | the check failed any other way (`429`, `5xx`, a network) | the title, an alert "Could not check the link" and "Try again" |

"Try again" asks for the check again. The check is never retried by itself, so a bad link does not
wait before it says so.

## The form

Two fields, both password fields with the show/hide toggle and a visible label: "New password" (a hint
with the minimum length, autocomplete `new-password`) and "Repeat the new password" (autocomplete
`new-password`). The button is "Save password".

- The form is checked in the browser on submit by the schema of the request (`resetPasswordRequestSchema`:
  8 to 128 characters) plus the repeat: a blank field is "required", a short one "too short", a repeat
  that differs is "The passwords do not match" under the repeat. Nothing is sent while a field is
  invalid; the first invalid field gets the focus.
- Only `{ "password" }` is sent: the repeat never leaves the browser.
- The button is disabled with a spinner while the request runs and a second submit sends nothing.

## What the answer does

| Answer                                        | Shown                                                             |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `204`                                         | the app opens `/login?reset=true` (the form is gone from history) |
| `400` `VALIDATION_FAILED`, `details.password` | the code under the "New password" field                           |
| `404` `NOT_FOUND` (used, expired or unknown)  | the shared invalid-link page instead of the form                  |
| `429` `TOO_MANY_REQUESTS`                     | an alert: too many attempts, try later                            |
| network error, `5xx`, an unparsable answer    | an alert: something went wrong, try again; the fields keep values |

The alert has `role="alert"` and is cleared when the next submit starts. A link that was valid when
the page opened and is used elsewhere before the submit ends on the invalid-link page.

## The login screen after a reset

`/login?reset=true` shows a message above the form, in a `role="status"` element: "The password is
changed. Log in with the new one." Nothing else on the screen changes; the message is part of the
address, so a reload keeps it, and without `reset=true` (or with any other value) there is none. All
sessions of the account were closed by the reset, so the person logs in with the new password.

## The invalid-link page

One page for every link that cannot be used, and meant for other link screens too (the invite page
will use it): the card with the title "This link is not valid" (the `h1`), a text "It has expired, has
been used or is mistyped. Ask for a new one." and the link "Remembered the password? Log in". It does
not say which of the cases it is and never shows the token.

## Accessibility and layout

Every control is reachable and works from the keyboard (Tab order: new password, its toggle, repeat,
its toggle, the button, the link). The card works from 320 px wide, checked at 390 px, in both color
schemes. The texts are in Ukrainian and English.

## Not in this change

The admin button that makes the link, the audit log, the invite page, an automatic log-in
after the reset (the API closes the sessions on purpose).
