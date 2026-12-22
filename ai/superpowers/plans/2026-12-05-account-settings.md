# Account Settings

**Goal:** MY-427: a person changes their name, and their language and theme live on the account:
`GET` and `PATCH /api/v1/account`, the two fields on `User`, both in the `register`, `login`,
`refresh` and `me` answers. Behavior: the spec of the same name.

**Decisions:** `api-layout-after-swoosh`, `api-tests-outside-src`, `zod-schemas-in-shared-package`,
`own-jwt-auth` stay as they are; no new record.

## Findings

- Item 5 of the issue (the user queries in `modules/users` with an exported `UsersService`) is
  already done by MY-438 (`split-auth-module`): `AuthService` and `AccountService` reach `User` only
  through `UsersService`. There is nothing to refactor first; this task adds methods to the service.
- `modules/account` exists (MY-428: `POST /password`, `POST /logout-all`). `GET` and `PATCH` go into
  its controller and service; no second module.
- The web app already has the lists and the defaults: `LANGUAGES` / `DEFAULT_LANGUAGE`
  (`shared/i18n/constants`) and `THEMES` / `DEFAULT_THEME` (`features/preferences/constants`): `uk`,
  `en`; `system`, `light`, `dark`; defaults `uk` and `system`. They move to `packages/shared`
  (`users/constants`) and the web files re-export them: the move is four lines, so it is in scope
  and leaves one source of truth.
- Defaults for existing rows and new registrations are `uk` and `system`, set by the database
  (`@default`), so the migration fills the old rows and `register` passes nothing. A test pins the
  database defaults to the shared constants.
- Enums in the database (`LANGUAGE`, `THEME`), like `WORKSPACE_ROLE`: a bad value cannot be stored,
  a new language is a migration anyway.
- `userSchema` (the public user) gets `language` and `theme`; that alone changes the answers of
  `register`, `login`, `refresh` and `me`, because they all use it. `PUBLIC_USER_SELECT` selects the
  two columns; `login` builds its user from the stored row, so it passes them on too.
- `GET` answers `{ user }` (the shape of `me`), `PATCH` the same: the client replaces its cached
  user with the answer. The `User` Prisma change is only these two columns and one migration (the
  parallel MY-415 adds a column to the same model; the overlap is resolved at the rebase).
- `PATCH` is partial. The name rule is the registration one, extracted as `nameSchema`. An empty
  body, or one with none of the three fields, is `400` (a typo in a field name must not look like
  success); there is no field to name, so `details` is absent. Unknown keys are stripped, like
  everywhere else.
- A user deleted after the token was issued: `GET` and `PATCH` answer `401`, as `changePassword`
  does (`PATCH` uses `update` and maps the missing row, Prisma `P2025`, to `401`).
- The e2e suite stubs Prisma, so the stored values are proved in the integration test, on
  PostgreSQL.

## Layout

- `packages/shared/src/users/`: `LANGUAGES`, `DEFAULT_LANGUAGE`, `THEMES`, `DEFAULT_THEME`;
  `languageSchema`, `themeSchema`, `nameSchema`; `userSchema` with the two fields; the `Language`
  and `Theme` types.
- `packages/shared/src/account/`: `updateAccountRequestSchema`, `accountResponseSchema`, their
  types.
- `apps/api/prisma/`: `LANGUAGE` and `THEME` enums, two columns in `models/user.prisma`, a
  migration.
- `apps/api/src/modules/users/`: `update`, the select with the two fields.
- `apps/api/src/modules/account/`: `GET` and `PATCH` in the controller, `getAccount` and `update` in
  the service, DTOs, OpenAPI.
- `apps/web`: the two constants files re-export from `@atrium/shared`; the test fixtures of `User`
  get the two fields.
- Docs: `ai/map.md`, `README.md` (endpoints).

## Tasks

Commits on `my-427-account-settings`; each one with its tests, the whole suite green.

1. **Docs.** This plan, the spec and their index lines (`docs:`).
2. **Language and theme on the user.** Constants, schemas, the enums, columns and migration, the
   select; the answers of `register`, `login`, `refresh` and `me` carry the fields; the web
   constants re-export the lists from `@atrium/shared` and the web fixtures get the fields
   (`feat:`). Test first: the schemas (allowed values), e2e (register, login and me return `uk` and
   `system`), integration (the database defaults and the constants agree).
3. **`GET` and `PATCH /account`.** `updateAccountRequestSchema`, `accountResponseSchema`,
   `UsersService.update` (with `isNotFoundError` for a missing row), the routes, OpenAPI (`feat:`).
   Test first: the schemas, e2e (`200`, partial update, allowed values, blank and over-long name, a
   bad language and theme, empty body, `401`, the OpenAPI document) and integration (a change is
   stored, the next login returns it, a stranger's row is untouched).
4. **Docs.** `ai/map.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand, on my own server and throwaway Postgres:
register (`uk`, `system` in the answer), `GET`, `PATCH` of the name, the language and the theme
together and one by one, `GET` again, a new login returns them; blank name, a 101-character name, a
bad language, a bad theme, an empty body, no token (`400` four times, `400`, `401`).
