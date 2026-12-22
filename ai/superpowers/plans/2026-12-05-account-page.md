# Account Page

**Goal:** MY-429: `/account` with the profile (name, avatar) and "Language and theme", and the
language and theme of the account applied after login and saved on change. Behavior: the spec of the
same name.

**Decisions:** `tanstack-query-for-server-state`, `route-guards-in-the-router`,
`config-driven-forms`, `relative-imports-inside-a-feature` stay as they are; no new record.

## Findings

- The user menu and the profile both need the avatar: `Avatar` of `@atrium/ui` already renders the
  initials, so nothing is extracted. No ui component is added: the screen has no select and no
  checkbox. Language and theme reuse the header menus (`LanguageMenu`, `ThemeMenu`); a section with
  a line of text and the two menus is enough, a radio group would be a new component for the same
  job.
- Features must not import each other's files, and the graph must have no cycle: `auth` applies the
  account's preferences, `preferences` saves them, `account` holds the endpoint. So `auth` →
  `preferences` → `account` → `shared`, and `account` never imports `auth`. For that the session
  query key moves to `shared/api` (`SESSION_QUERY_KEY`): `account` writes the saved user into the
  session cache without knowing the auth feature.
- The profile reads `GET /account` through its own query, so its states are honest (pending, error,
  filled) and the screen needs no session hook. The name form uses `nameSchema` of `@atrium/shared`,
  exported for it, in a one-field schema; `updateAccountRequestSchema` carries a refinement and
  cannot be narrowed.
- Where a session opens: `openSession` (login, registration) and `fetchSession` (the refresh at
  start). Both call `applyAccountPreferences(user)` of `preferences`: the language through
  `setLanguage`, the theme into the store, which persists it to the browser. The refresh that the
  `401` interceptor makes is not a new session and is left alone.
- Saving: `useSetTheme` and the new `useSetLanguage` apply locally, then, when an access token
  exists, call `useUpdateAccountMutation` with `mutate` (not `mutateAsync`), so a failure is a
  silent mutation error. The mutation puts the answer into the session cache and the account query.
- `/account` is a top-level protected route in a new pathless layout `_plain` (`PlainLayout`: the
  header and the content, no sidebar), outside `_shell`, so the workspace shell can move under
  `/w/$slug` independently. `Header` takes its sidebar props as optional and omits the menu button
  without them.

## Layout

- `apps/web/src/features/account/`: `account-service/`, `account-query/`, `hooks/` (`use-account`,
  `use-update-account-mutation`), `constants/` (the name field), `schemas/` (`profile-schema`),
  `profile-form/`, `profile-section/`.
- `apps/web/src/features/preferences/`: `utils/apply-account-preferences/`,
  `hooks/use-set-language`, `hooks/use-save-preferences`, `preferences-section/`; `useSetTheme` and
  `LanguageMenu` use them.
- `apps/web/src/features/auth/`: `openSession`, the session query and the user menu link.
- `apps/web/src/shared/`: `SESSION_QUERY_KEY`, `API_ROUTES.ACCOUNT`, `ROUTES.ACCOUNT`, the texts.
- `apps/web/src/app/`: `routes/_plain.tsx`, `routes/_plain/account.tsx`, `layout/plain-layout/`;
  `apps/web/src/pages/account-page/`; `packages/shared` exports `nameSchema`.

## Tasks

Commits on `my-429-account-page`; each `feat:` test first and committed with its code.

1. **Docs.** This plan and the spec with their index lines (`docs:`).
2. **Preferences follow the account.** `SESSION_QUERY_KEY`, `AccountService` with
   `useUpdateAccountMutation`, `applyAccountPreferences` called by `openSession` and the session
   query, `useSetLanguage` and `useSetTheme` saving when signed in (`feat:`). Tests: applying after
   login and restore (language, theme, browser storage), a saved choice sends one field, nothing is
   sent before login, a failed save keeps the choice.
3. **The account screen.** `nameSchema` export, the profile, the section, the layout, the route, the
   page and the user menu link (`feat:`). Tests: the name saved (request, header name), the field
   error from the server and from the schema, the load error with Retry, the route behind the guard,
   the menu link.
4. **Docs.** `ai/map.md` (cut elsewhere, it is at its limit), `README.md` if a line is wrong,
   `ai/rules/react.md` if the feature order needs a line (`docs:`).
