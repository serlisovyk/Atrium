# Auth Screens Implementation Plan

**Goal:** MY-411: a person can register and log in from the browser; errors show at their fields, in
both languages.

**Spec:** `ai/superpowers/specs/2026-12-05-auth-screens.md`. Decisions: `errors-translated-by-code`,
`react-hook-form-and-i18next`, `zod-schemas-in-shared-package`, `axios-base-service`,
`own-components-and-css-modules`, `tanstack-router`.

## Author's decisions (final)

- Translation by code: `details` carries a field error code; `FIELD_ERROR_CODE` is `REQUIRED`,
  `TOO_SHORT`, `TOO_LONG`, `INVALID_EMAIL`, `INVALID`, `EMAIL_TAKEN`; one function in
  `packages/shared` maps a zod issue to a code and both apps use it.
- No "repeat password" field; one `PasswordField`.
- A centered card with the name Atrium, the form and a link to the other screen; the language and
  theme menus of the header in a corner.

## Approach

- **Mapping.** `toFieldErrorCode(issue)` in `packages/shared/src/errors/`. It reads only `code`,
  `origin`, `minimum` and `format`, so it accepts both a final zod issue (the API) and a raw one
  (the web). `invalid_type` is `REQUIRED`: the issue carries no input to tell a missing value from a
  wrong type, and a typed client never sends the latter. `invalid_format` of `email` is
  `INVALID_EMAIL`. An empty value is `REQUIRED` as the spec says: `emailSchema` checks a minimum
  length of 1 after the trim and before its pipe to `z.email()`, and the registration password
  checks a minimum of 1 with `abort: true` before its minimum of 8, so an empty field yields one
  `too_small` issue of minimum 1.
- **Client validation without a wrapper.** zod 4 takes an `error` function per parse, and
  `zodResolver(schema, { error: toFieldErrorCode })` passes it through. A form error message is then
  the code, exactly like a server field error
  (`setError(field, { type: 'server', message: code })`). `shared/forms` holds that option object
  (`ZOD_RESOLVER_OPTIONS`), `applyFieldErrors` and `useTranslateFieldError()`, which turns such a
  message into `errors.field.<code>` text. No custom resolver is needed.
- **Server error parsing.** `parseApiError(error)` in `shared/api/utils`: an axios error whose body
  passes `errorResponseSchema` gives `{ code, fieldErrors }` (`fieldErrors` from
  `fieldErrorsSchema`, `{}` when `details` does not parse); anything else gives
  `{ code: undefined, fieldErrors: {} }`.
- **Form-level error.** The auth feature maps the parsed error to a `FormErrorKind`: field errors
  present means none; `INVALID_CREDENTIALS` and `TOO_MANY_REQUESTS` have their own text; anything
  else is `GENERAL`. `AuthForm` renders the `role="alert"` and the submit button (disabled, with
  `Spinner`, while pending); each form's hook guards the submit with `isPending`.
- **Where the corner menus live.** `app/layout/auth-layout` renders `LanguageMenu` and `ThemeMenu`
  from the public index of `features/preferences` and the `Outlet`; the pathless route `_auth` uses
  it. The pages stay in `features/auth` and know nothing of the menus, so
  `app -> features -> shared` holds.
- **Routes.** `_auth.tsx`, `_auth/login.tsx` and `_auth/register.tsx` next to `_shell`; URLs of the
  existing routes do not change. After a success: `navigate({ to: '/' })`.
- **`packages/ui`.** `TextField`, `PasswordField` and `Spinner` get their `index.tsx` and are
  exported from the package root again.

## Layout

- `packages/shared/src/errors/`: `constants/field-error-code.constants.ts` (and an internal
  `zod-issue.constants.ts`), `schemas/field-errors-schema/`, `types/`, `utils/to-field-error-code/`.
- `apps/api/src/common/errors/errors.utils.ts`: `toFieldMessages` becomes `toFieldErrors`.
- `apps/web/src/shared/api/utils/parse-api-error/`, `shared/forms/`, locale keys `auth.*` and
  `errors.*`.
- `apps/web/src/features/auth/`: `login-page/`, `register-page/`, `login-form/`, `register-form/`,
  `auth-card/`, `auth-form/` (with `form-error/` and `submit-button/`), `hooks/` (`use-login-form`,
  `use-register-form`), `constants/`, `types/`, `utils/` (`resolve-form-error`,
  `to-form-error-kind`).
- `apps/web/src/app/layout/auth-layout/`, `app/routes/_auth*`.

## Tasks

Commits on `my-411-auth-screens`; each `feat:` test first and committed with its code.

1. **Docs.** This plan and the spec, with their index lines (`docs:`).
2. **Dependencies.** `react-hook-form` and `@hookform/resolvers` in `apps/web` (`build:`).
3. **Field codes in shared.** `FIELD_ERROR_CODE`, `toFieldErrorCode`, `fieldErrorsSchema`, with
   tests.
4. **Codes in the API.** `details` of a failed validation and of the `409` carry codes. The e2e,
   integration and unit tests change first; the OpenAPI wording follows. Only the one `details`
   value of the `409` in `auth.service.ts` changes in `modules/auth`.
5. **Form building blocks.** `parseApiError`, `shared/forms`, the locale keys; the `ui` exports.
6. **Screens and routes.** `AuthCard`, `AuthForm`, `LoginPage`, `RegisterPage`, the `_auth` layout
   and the `/login` and `/register` routes in one commit: the typed `Link` of each card needs the
   route of the other screen to exist.
7. **Docs.** `ai/map.md`, `ai/rules/api.md`, `README.md`, the decision statuses (`docs:`).

## Tests

- Shared: every issue shape of `loginRequestSchema` and `registerRequestSchema`,
  `fieldErrorsSchema`.
- API: the unit test of `toErrorDetails`, the e2e of register and login `400` and `409`.
- Web: `parseApiError`; each form in `uk`: field errors at the fields, a server `409` at the email,
  a login `401`, a `429`, a `500` and a network error in the alert, the pending state (disabled,
  spinner, one request for a double submit), the `autocomplete` attributes; the router test: the
  screens render outside the shell, link to each other and a success opens the overview.

## Verification

The checks of `AGENTS.md`; the manual API check on a throwaway PostgreSQL (`400` details with codes,
the `409` with `EMAIL_TAKEN`, a wrong password `401`). The orchestrator runs the browser check.
