# Account Security Sections

**Goal:** MY-430: the "Пароль" and "Сеанси" sections of `/account`: change the password, log out on
every device. Behavior: the spec of the same name.

**Decisions:** `tanstack-query-for-server-state`, `config-driven-forms`,
`own-components-and-css-modules`, `relative-imports-inside-a-feature` apply; no new record.

## Findings

- `POST /account/password` closes every other session in one transaction and keeps the caller's: the
  refresh cookie and the access token stay valid, so the web changes no auth state; it clears the
  form and says the password changed. `POST /account/logout-all` closes all sessions and clears the
  cookie, so the web ends its session exactly like a logout (`closeSession`) and goes to the login.
- Feature order is `auth` → `preferences` → `account`, and `account` never imports `auth`. Log out
  everywhere ends the session, so it lives in `auth` (`authService.logoutAll`,
  `useLogoutAllMutation`, `SessionsSection`, the confirm dialog), next to `useLogoutMutation`; the
  password belongs to `account` (`PasswordSection`). The page composes both.
- The form has a repeated password. `passwordFormSchema` (in `account/schemas`) extends
  `changePasswordRequestSchema` of `@atrium/shared` with `confirmPassword` and a refinement; the
  request sends only the two fields the API knows. A refinement issue has no field code yet, so
  `FIELD_ERROR_CODE.MISMATCH` is added and `toFieldErrorCode` names a `custom` issue `MISMATCH` (the
  API only reads issues with a path, so no response changes).
- The wrong current password comes from the API as `details.currentPassword: WRONG_PASSWORD` and
  lands on the field through `Form`; `WRONG_PASSWORD` is already translated.
- The confirmation is the `Dialog` of `@atrium/ui` (a native `<dialog>`) with the question and two
  buttons; no new ui component. A failed request keeps the dialog open and shows a `role="alert"`.

## Layout

- `packages/shared`: `FIELD_ERROR_CODE.MISMATCH`, the `custom` mapping.
- `apps/web/src/features/account/`: `account-service` (`changePassword`),
  `hooks/use-change-password-mutation`, `constants` (the three fields),
  `schemas/password-form-schema`, `password-form/`, `password-section/`.
- `apps/web/src/features/auth/`: `authService.logoutAll`, `hooks/use-logout-all-mutation`,
  `logout-all-dialog/`, `sessions-section/`.
- `apps/web/src/shared/`: `API_ROUTES.PASSWORD` and `LOGOUT_ALL`, the texts; `pages/account-page`.

## Tasks

Commits on `my-430-account-password-sessions`; each `feat:` test first and committed with its code.

1. **Docs.** This plan and the spec with their index lines (`docs:`).
2. **Password.** `MISMATCH`, the service call, the mutation, the form, the section, the page and the
   texts (`feat:`). Tests: the request body without the repeat, the field errors (blank, short,
   mismatch, wrong current password), the success message and the cleared form, no change of the
   access token.
3. **Sessions.** `logoutAll`, the mutation, the dialog, the section and the page (`feat:`). Tests:
   the dialog opens and cancels without a request, the confirm calls the API, closes the session and
   shows the login, a failure keeps the session and shows an alert.
4. **Docs.** `ai/rules/api.md` field codes and the line in the account page spec that deferred these
   sections; `ai/map.md` names no account sections and stays as it is (`docs:`).
