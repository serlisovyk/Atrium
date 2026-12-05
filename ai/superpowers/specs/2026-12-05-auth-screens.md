# Auth Screens

Spec for MY-411: the login and registration screens, and the field error codes of the API that they
need. The endpoints are in `2026-12-05-user-registration.md`, `2026-12-05-login-access-token.md` and
`2026-12-05-auth-rate-limit.md`; the session the screens open is in `2026-12-05-web-session.md`. Why
errors are translated in the web app is the decision `errors-translated-by-code`, why the forms use
the shared schemas is `react-hook-form-and-i18next`. Protected routes, the redirect of a signed-in
user, the return to the original address and the logout button are MY-412.

## Field error codes (API contract)

`details` of an error answer maps a field name (a dotted path when nested) to **one code**, the first
issue of that field, instead of English text. The codes are `FIELD_ERROR_CODE` of `@atrium/shared`:

| Code            | Meaning                                                           |
| --------------- | ----------------------------------------------------------------- |
| `REQUIRED`      | missing, or an empty string                                       |
| `TOO_SHORT`     | shorter than the minimum                                          |
| `TOO_LONG`      | longer than the maximum                                           |
| `INVALID_EMAIL` | not an email                                                      |
| `INVALID`       | any other failed rule                                             |
| `EMAIL_TAKEN`   | the email is already registered (`409`, not produced by a schema) |

- One function of `@atrium/shared` maps a zod issue to a code; the API builds `details` of
  `VALIDATION_FAILED` with it and the web app validates its forms with it.
- `400` `VALIDATION_FAILED`: `details` is `{ "<field>": "<code>" }`, for example
  `{ "password": "TOO_SHORT" }`.
- `409` `CONFLICT` on registration: `details` is `{ "email": "EMAIL_TAKEN" }`. The top-level code
  stays `CONFLICT`; `message` stays English.
- `@atrium/shared` exports `fieldErrorsSchema`, a record of field to code, so a client can parse
  `details` safely; `errorResponseSchema.details` stays `unknown`.

## Screens

`/login` and `/register` are outside the shell: no header, no sidebar. A centered card holds the name
Atrium, a title (the one `h1`), the form and a link to the other screen. The language and the theme
menus of the header sit in the top corner of the page. The card works from 320 px wide, in both
themes.

| Screen   | Fields                                                             | Button   |
| -------- | ------------------------------------------------------------------ | -------- |
| Login    | email, password (with the show/hide toggle)                        | Log in   |
| Register | name, email, password (with the show/hide toggle; no repeat field) | Register |

- Every field has a visible label. The password field of registration shows its minimum length as a
  hint. Autocomplete: login `email` and `current-password`; registration `name`, `email` and
  `new-password`.
- The form is checked in the browser by the schema of the request (`loginRequestSchema`,
  `registerRequestSchema`) on submit; nothing is sent while a field is invalid. Fields are re-checked
  on change after the first submit. The first invalid field gets the focus.
- A field error shows under its field, in the current language, and is announced.
- The server's `details` show at their own fields in the same way.
- After a success, the app opens the home page `/`. No redirect for a signed-in visitor and no return
  to the original address.

## Errors of a submit

| Answer                                      | Shown                                                     |
| ------------------------------------------- | --------------------------------------------------------- |
| `400` / `409` with `details`                | at the fields (`EMAIL_TAKEN` under the email)             |
| login `401` `INVALID_CREDENTIALS`           | an alert above the button, not saying which part is wrong |
| `429` `TOO_MANY_REQUESTS`                   | an alert: too many attempts, try later                    |
| network error, `5xx`, any unparsable answer | an alert: something went wrong, try again                 |

The alert has `role="alert"` and is cleared when the next submit starts. An error without a
parsable body is the general one.

## While the request runs

The submit button is disabled and shows a spinner; the form ignores a second submit (a click, Enter),
so one request is sent.

## Translation

Every string is a key in both locales (`uk` primary, `en`): titles, labels, buttons, links, the hint,
the three alerts and each field error code. A field error is `errors.field.<code>`.

## Not in this change

Protected routes, a redirect for a signed-in user, the return to the original address, the logout
button (MY-412); browser scenarios (MY-413); a "repeat password" field; password strength rules
beyond the length.
