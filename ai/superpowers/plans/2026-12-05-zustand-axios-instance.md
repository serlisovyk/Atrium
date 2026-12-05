# Zustand access token and the axios instance

**Goal:** MY-440: the review of MY-410 as code. The access token lives in a Zustand store, the
session-lost emitter and the Web Lock are gone, and the axios instance and its interceptors are two
plain files. No observable behavior changes, so there is no spec: the existing tests pin it.

**Decisions:** a new record, `axios-instance-and-shared-refresh`, supersedes `axios-base-service`
(the refresh no longer runs under a Web Lock); `auth-tokens`, `tanstack-query-for-server-state`,
`relative-imports-inside-a-feature` stay as they are.

## Author's decisions (final, 2026-12-05)

- Zustand without an emitter: `useSession` derives `null` from a missing token.
- One shared refresh promise, no Web Lock: the 10 s replay window of the API covers two tabs.
- The instance is `API`, in `axios.instance.ts`, with `axios.interceptors.ts` next to it.

## Findings

- When the refresh fails, `clear()` empties the store; `useSession` reads the token with a selector, so
  every screen sees an anonymous session at once. The cached user is not rewritten, it is simply not
  shown while the token is `null`; `openSession` and `closeSession` still set the query data.
- The interceptors need the instance to repeat a request, and the instance installs them: the
  interceptor file exports `attachInterceptors(client)` and `axios.instance.ts` calls it, so there is
  no import cycle. The refresh keeps its own axios instance without interceptors.
- The one-line guard rule is already in `ai/rules/style.md` ("One-line guards"); item 5 of the issue
  needs no further change there.
- MY-441 owns `app`, `pages`, `shared/i18n/utils` and `shared/utils/local-storage`; MY-439 renames the
  tests. This branch keeps `*.test.ts(x)` and touches only `shared/api` and the session parts of
  `features/auth`.

## Layout

`apps/web/src/shared/api/`: `auth-store/` (`useAuthStore`), `hooks/use-access-token/`,
`types/auth-state.types.ts`, `axios-instance/` (`axios.instance.ts`, `axios.interceptors.ts`),
`refresh-access-token/`, `base-service/`. Removed: `access-token/`, `session-lost/`, `api-client/`,
`refresh-session/`, `REFRESH_LOCK_NAME`, `installWebLocks`.

## Tasks

Commits on `my-440-zustand-axios-instance`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Store.** `useAuthStore` and `useAccessToken` replace `accessTokenStore`; `useSession` derives
   `null` without a token. Test first: the store, and `useSession` after `clear()` (`feat:`).
3. **Refresh.** `refreshAccessToken` with a shared promise replaces `refreshSession` and the Web Lock;
   a failed refresh calls `clear()`; the emitter, its type, its subscription in `AuthProvider` and the
   Web Locks stub go (`refactor:`).
4. **Instance.** `API` and `attachInterceptors` replace `apiClient`, `attachBearer` and
   `createUnauthorizedHandler` (`refactor:`).
5. **Docs.** The new decision record and its index line, `ai/rules/react.md`, `ai/map.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. In the browser, on my own servers: log in, damage the access token in the
store so several requests get `401` at once and see one refresh and the repeats; make the refresh fail
and see the session become anonymous; desktop and 390 px, light and dark.
