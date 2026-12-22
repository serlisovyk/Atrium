# Protected Routes Implementation Plan

**Goal:** MY-412: the shell opens only for a signed-in user, a sign-in returns to the address that
was asked for, and the header has a logout.

**Spec:** `ai/superpowers/specs/2026-12-05-protected-routes.md`. Decisions:
`route-guards-in-the-router` (written with this plan), `tanstack-router`,
`tanstack-query-for-server-state`, `auth-tokens`, `relative-imports-inside-a-feature`.

## Author's decisions (final)

- Comments carried over from MY-410: logout clears the whole query cache, not only the token, and a
  protected screen waits for the session restore before it decides to redirect.
- `Menu` of `packages/ui` is the menu to use for the user menu.

## Approach

- **Guards are `beforeLoad` of the route, not components.** A reactive component guard would fight
  the logout (it redirects to `/login?redirect=...` the moment the session ends, while the logout
  wants a clean `/login`) and the sign-in (it bounces a visitor home while the form opens the return
  address). A `beforeLoad` runs on a navigation only, awaits the session query (`ensureQueryData`,
  deduplicated with the restore at start) and so never flashes `/login`.
- **The `QueryClient` goes into the router context.** `app/query-client.ts` holds the one client;
  `createAppRouter(queryClient, history?)` passes it as `context`; `Providers` takes it as a prop.
  `__root.tsx` uses `createRootRouteWithContext`. The tests build a client of their own.
- **Session read.** `readSession(queryClient)` in `features/auth` awaits the session query and
  returns `null` when the access token is gone, the same rule as `useSession`.
- **`requireSession(queryClient, href)`** throws `redirect` to `/login` with the `redirect` search
  parameter and `replace` when there is no user; `redirectGuest(queryClient)` throws `redirect` to
  `/` with `replace` when there is one. `_shell` calls the first, `_auth` the second.
- **`redirect` parameter.** `loginSearchSchema` (zod, `redirect` optional, `.catch` to `undefined`)
  is the `validateSearch` of `/login`, so the typed redirect of `requireSession` knows the
  parameter. `resolveRedirect(value: unknown)` returns a safe internal path or `/`: the value is a
  string that starts with `/`, is resolved with `new URL` against a fixed origin, and the origin
  must stay the same (that rejects `//evil.com` and `/\evil.com`); the result is the path, the
  search and the hash.
- **Return after login.** `useLoginForm` reads `redirect` with `useSearch({ strict: false })` and
  calls `navigate({ href: resolveRedirect(...), replace: true })`; the registration form replaces to
  `/`.
- **Logout.** `useUserMenu` (in `features/auth`) returns the user and `logout`: `mutate` of
  `useLogoutMutation` with `onSuccess` navigating to `/login` with `replace`. `closeSession` removes
  every query but the session one and sets the session to `null`, so the session observer does not
  refetch. `UserMenu` is a `Menu` with the user's name as its label, an `Avatar` and the name (from
  768 px) as its trigger, and one `MenuItem`.
- **`MenuItem` export.** `MenuItem` exists in `packages/ui` but is not exported, and a logout is not
  a radio. The author approved exporting it from the three indexes (three lines); nothing else in
  `packages/ui` changes.
- **Tests that render the shell** sign in through the `fetch` stub (the refresh answers with a
  user), which is what a reload with a cookie does.

## Layout

- `apps/web/src/shared/config/`: `ROUTES` and `API_ROUTES`, the one home of route and API paths (a
  `refactor:` commit right after the docs one, which also replaces the literals that already exist).
- `apps/web/src/app/`: `providers/` (`Providers`, `QueryProvider`), `query-client.ts`,
  `types/router-context.types.ts`, `router.ts`, `routes/__root.tsx`, `_shell.tsx`, `_auth.tsx`,
  `_auth/login.tsx`, `testing/render-route.tsx`.
- `apps/web/src/features/auth/`: `user-menu/`, `hooks/use-user-menu/`,
  `schemas/login-search.schema.ts`,
  `utils/{read-session,require-session,redirect-guest,resolve-redirect}/`; `closeSession` changes.
- `apps/web/src/app/layout/header/`: the user menu next to the preference menus.
- `eslint.config.js`: `only-throw-error` allows the router's `Redirect`, which `beforeLoad` throws.
- Locale key `auth.logout`.

## Tasks

Commits on `my-412-protected-routes`; each `feat:` test first and committed with its code.

1. **Docs.** This plan, the spec and the decision record, with their index lines (`docs:`).
2. **Logout clears the cache.** `closeSession` removes every query but the session one.
3. **Redirect target.** `resolveRedirect` and `loginSearchSchema`, with the table of inputs as
   tests.
4. **Guards and the return.** The router context, `readSession`, `requireSession`, `redirectGuest`,
   the `_shell` and `_auth` routes, `useLoginForm` and the registration form navigating with
   `replace`; the router tests: redirect with the address, no flash on a reload with a valid cookie,
   a signed-in visitor leaves `/login` and `/register`, return to the address, an external
   `redirect` is ignored.
5. **User menu and logout.** `MenuItem` export, `UserMenu`, `useUserMenu`, the header, the locale
   keys; tests: the menu shows the name, logout calls the API, opens `/login`, and Back does not
   open the shell.
6. **Docs.** `ai/map.md`, `ai/rules/react.md` (guards), `README.md` if needed (`docs:`).

## Verification

The checks of `AGENTS.md`, then the browser against a throwaway API and database: every route of the
spec, at desktop width and 390 px, keyboard and mouse, both themes, both languages.
