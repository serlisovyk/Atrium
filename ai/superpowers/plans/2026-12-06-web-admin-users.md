# Admin users page

**Goal:** MY-433: the page `/admin/users` for the server admin: search, a paged list, ban with a
reason, unban, a reset link shown once with a copy button; a user-menu item only the admin sees.
Behavior: the spec of the same name. The API is MY-431/MY-432 (`GET /api/v1/admin/users`, ban,
unban, reset link).

**Decisions:** none new; `queries-layer-and-api-query-keys` and `session-area-and-components-folder`
shape the feature.

## Decisions of the author

- **How the web learns who the admin is.** Chosen: `isServerAdmin: boolean` on the `me` response
  (`{ user, isServerAdmin }`), computed in `AuthService.me` from `ADMIN_EMAIL` with the same
  comparison as `ServerAdminGuard`; one source of truth for "is the admin" shared by the guard and
  `me`. The web reads it from the `me` query it already has (the session). Alternatives: (a) probe
  `GET /admin/users` and treat `404` as "not admin": no API change, but an admin request on every
  page load, and a `404` is an answer that the client must not read as a failure; (b) put the flag
  on `userSchema`: it would reach login and register responses and every place a user is shown, a
  wider contract change than the one need.
- **Layout.** Chosen: `routes/_plain/admin/users.tsx`, the `_plain` layout (header, no sidebar) of
  `/account`: the page is about the server, not about a workspace, so a workspace sidebar would be
  wrong. The user menu links to it. Alternative: `_shell` with the sidebar, which would show
  workspace items on a page that has none.

## Choices made in this plan

- **The flag in the web.** The session comes from `refresh`, `login` and `register`, none of which
  carries the flag, so it is read from `me` by a query of its own (`API_QUERY_KEYS.ME`,
  `serverAdminQueryOptions`, `staleTime: Infinity`, `enabled` only with an access token,
  `closeSession` removes it like any user query). It holds a boolean; a failed `me` reads as "not
  the admin". `renderRoute` seeds it as `false` so the other specs make no extra request; the admin
  specs pass `isServerAdmin`, or `null` to ask a stub.
- **Not found for others.** `beforeLoad` of `/admin/users` calls `requireServerAdmin`: a false flag
  throws `notFound()`, so the page answers like an unknown route. The flag only hides the UI; the
  API stays the only real check. A not-found thrown in a route's own `beforeLoad` is shown by the
  parent that has a `notFoundComponent` in place of that parent's layout, so
  `routes/_plain/admin.tsx` is a bare `Outlet` route with `NotFoundPage`: the header stays.
- **List.** `useAdminUsersQuery({ searchTerm, page })` with `placeholderData: keepPreviousData`;
  search and page live in the route search params (`searchTerm`, `page`, zod with `.catch`), so a
  reload and the back button keep the place. A search resets the page to 1. No paging component
  exists, so a small previous/next pair with "Page 1 of 3" lives in the feature.
- **Ban.** A `Dialog` with a `TextField` for the reason and the `banUserRequestSchema` of
  `@atrium/shared` through `<Form>`; the banned row shows the reason and a status badge. Unban is a
  `ConfirmDialog`. The signed-in admin's own row has no ban and no unban action (the API refuses it
  too); the id comes from the session.
- **Reset link.** The mutation returns the link once; a dialog shows it with a copy button (the
  invite-link pattern) and the link is never put in the query cache or in the URL: the mutation
  result lives in the dialog's state and goes away when the dialog closes.
- **Mutations** declare `meta.invalidates` for the admin users key (a prefix of every page key); no
  `retry`. The reset link mutation has no `meta`: its result is the link, kept only in the row's
  dialog.
- **Shared on the way.** `useCopyText` moves to `shared/hooks` and `formatInviteDate` to
  `shared/utils/format-date` (`formatDate`), two refactor commits, so the invite and the reset-link
  dialogs use one copy.

## Layout

- `packages/shared`: `isServerAdmin` in `meResponseSchema` (+ spec).
- `apps/api`: `AuthService.me` reads `auth.adminEmail`; `MeResponseDto`; e2e in `tests/e2e/auth/me`.
- `apps/web/src/shared/config`: `API_ROUTES` (admin users, ban, unban, reset link),
  `API_QUERY_KEYS.adminUsers`, `ROUTES.ADMIN_USERS`.
- `apps/web/src/features/admin/`: `admin-service/`, `queries/`, `schemas/`, `types/`,
  `components/{admin-users-screen,admin-users-search,admin-users-list,admin-user-item,admin-users-pager, ban-user-dialog,reset-link-dialog}/`,
  `hooks/use-admin-users-search/`, `utils/build-reset-link/`, `testing/`.
- `apps/web/src/shared`: `hooks/use-copy-text/`, `utils/format-date/`.
- `apps/web/src/features/auth`: `serverAdminQueryOptions`, `useServerAdminQuery`,
  `requireServerAdmin`, the `UserMenu` item.
- `apps/web/src/pages/admin-users-page/`, `routes/_plain/admin.tsx`,
  `routes/_plain/admin/users.tsx`, `route-tree.gen.ts`.
- Locales `uk` and `en`: `admin.*`. Docs: `ai/map.md`, the README, this plan and spec with their
  indexes.

## Tasks

Commits on `my-433-admin-users-page`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Shared pieces.** `useCopyText` and the date formatter move to `shared` (`refactor:` twice).
3. **Flag.** `isServerAdmin` in the schema, `me`, OpenAPI, e2e (`feat:`). Test first: `me` answers
   `true` for the account of `ADMIN_EMAIL`, `false` for another, `false` when `ADMIN_EMAIL` is
   unset.
4. **Page.** Config, service, queries, screen, dialogs, route guard, user-menu item (`feat:`). Test
   first: access (admin sees, other gets not-found, no admin menu item), search, a ban with a
   reason, the reset link shown once, no ban on the own row.
5. **Docs.** `ai/map.md` and the README (`docs:`).

## Verification

The checks of `AGENTS.md` plus the API integration line, a manual curl check of `me` (admin and not)
on a throwaway server and Postgres. The controller runs the page in a browser.
