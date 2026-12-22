# Reset page

**Goal:** MY-434: the page `/reset/<token>` sets a new password by a reset link and leads to the
login screen with a message; one shared page for an invalid link. Behavior: the spec of the same
name. The API is MY-432 (`2026-12-05-password-reset-links.md`).

**Decisions:** none new; `queries-layer-and-api-query-keys` and `session-area-and-components-folder`
shape the feature.

## Choices made in this plan

- **Guest route.** `routes/_auth/reset.$token.tsx` sits under `_auth`, so a signed-in visitor goes
  home like on `/login`. The alternative, a route outside the guard, would need a layout of its own
  and a way to keep a session that the reset has just closed on the server; the issue asks for the
  guest flow.
- **Check first.** The API has a check endpoint, so the page asks it before it shows the form: a
  dead link never shows a form that cannot work. The query has `retry: false` (a `404` is an answer,
  not a failure) and its key is `API_QUERY_KEYS.passwordReset(token)`.
- **Invalid is a state of the query.** A `404` of the check, and a `404` of the reset itself (the
  link was used meanwhile), both end in the same place: the reset mutation invalidates the check
  query on a `NOT_FOUND` and the refetch answers `404`. One flag, `isInvalid`, no copy of server
  state in component state.
- **The shared page.** `pages/invalid-link-page` is a page of its own (`AuthCard`, a title, a text,
  the login link) so the invite page can render it too. The reset page hands it to the feature as a
  node (`invalidLink`), as `MembersOverview` takes `actions`: a feature never imports a page and the
  page holds no logic.
- **Message after the reset.** A search param of `/login`: `reset=true`, added to
  `loginSearchSchema` (`z.literal(true)` with `.catch(undefined)`). It is the smallest piece that
  fits: no store, no `sessionStorage`, survives a reload, and the router already types the search of
  `/login`. The notice is a component of the auth feature, `LoginNotice`, inside the login card.
- **Repeat field.** `resetPasswordFormSchema` extends `resetPasswordRequestSchema` with
  `confirmPassword` and a refine on it (the pattern of `passwordFormSchema` in the account feature);
  only the password is sent.
- **Route param.** The route component is a small wrapper that reads `Route.useParams()` and passes
  `token` to the page: a typed token, no `strict: false`. The page props are the first in `pages/`,
  so they live in `pages/types/` (the rule of `ai/rules/style.md`: props in a `types/` folder, one
  file per unit).

## Layout

- `packages/shared`: unchanged (`resetPasswordRequestSchema`, `passwordResetStatusResponseSchema`
  exist).
- `apps/web/src/shared/config`: `API_ROUTES.passwordReset(token)`,
  `API_QUERY_KEYS.passwordReset(token)`.
- `apps/web/src/features/password-reset/`: `password-reset-service/`, `queries/`
  (`useResetLinkQuery`, `useResetPasswordMutation`), `schemas/`, `constants/` (fields, defaults),
  `types/`, `components/reset-password-screen/` (the states), `components/reset-password-form/`.
- `apps/web/src/features/auth/`: `components/login-notice/`, `reset` in `loginSearchSchema`.
- `apps/web/src/pages/reset-password-page/`, `pages/invalid-link-page/`, `pages/types/`,
  `pages/login-page` (the notice).
- `apps/web/src/app/routes/_auth/reset.$token.tsx`, `route-tree.gen.ts`.
- Locales `uk` and `en`: `passwordReset.*`, `invalidLink.*`, `auth.login.resetDone`,
  `auth.rememberedPassword`.
- Docs: `ai/map.md` (the feature folder, the route), this plan and spec with their indexes.

## Tasks

Commits on `my-434-web-reset-page`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Login notice.** `reset` in the login search, `LoginNotice` (`feat:`). Test first: the notice
   shows for `?reset=true` and not otherwise; the login page spec.
3. **Reset page.** Config paths, service, queries, schema, form, screen, both pages, the route
   (`feat:`). Test first: the schema (repeat), the service and queries (check, `404`), the form and
   screen (success to login, field errors, a short password at its field, the invalid link on check
   and on submit, `429`, a failed check with retry), the pages.
4. **Docs.** `ai/map.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the page in a browser against a real server: desktop
and 390 px, keyboard, both color schemes, a valid link, then the same link again.
