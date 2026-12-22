# Web Session Implementation Plan

**Goal:** MY-410: the web app restores its session on start, calls the API with the access token and
refreshes it once on `401`, with no screen.

**Spec:** `ai/superpowers/specs/2026-12-05-web-session.md`. Decisions: `axios-base-service` (written
with this plan), `auth-tokens`, `tanstack-query-for-server-state`, `zod-schemas-in-shared-package`,
`relative-imports-inside-a-feature`.

## Author's decisions (final)

- axios, with a `BaseService` class whose protected `get`, `post`, `patch` and `delete` take the zod
  schema of the response, validate `data` and return the parsed value; a feature's service extends
  it.
- The `Bearer` header and the refresh on `401` are interceptors of the instance in `shared/api`; the
  refresh runs under `navigator.locks`, one in-flight promise serves all pending `401`s, a request
  is repeated once, and the refresh request never triggers a refresh.
- The user lives in TanStack Query (a session query that resolves to `User | null`); the token is a
  module variable outside React; no Zustand.

## Findings

- axios runs on `fetch` with `adapter: 'fetch'`, so the `fetch` stub of the tests still works. Its
  `Request` needs an absolute URL and jsdom's does not know the page origin, so the test setup wraps
  `Request` to resolve a relative URL against `location`. `withCredentials` becomes
  `credentials: 'include'` (checked).
- A `204` has an empty string as its `data`: logout is validated with `z.literal('')`.
- The refresh uses a second axios instance without interceptors. The loop is impossible by
  construction, there is no flag to forget, and `shared/api` has no import cycle between the
  instance, its interceptor and the refresh.
- A request records the token it carried (`sentAccessToken`). That tells a request without a token
  (login: no refresh) from one with it, and a late `401` of an old token (repeat without a refresh)
  from a fresh one.
- The module state (token, listeners, the in-flight promise) is private to the file that owns it and
  reached through one exported object or function, which keeps one export per file.
- The web app now refreshes on every start, so every test that renders `Providers` would call the
  network. The setup stubs `fetch` with an anonymous answer (`401`) before each test.
- Web Locks: used directly in the code (every target browser has them); the setup stubs
  `navigator.locks` with a queue per name.
- Logout does not clear other queries: none hold user data yet. MY-412 revisits it with the screens.

## Layout

`apps/web/src/shared/api/`: `index.ts`, `axios.d.ts` (the request flags), `constants/`, `types/`,
`schemas/` (`emptyResponseSchema`), `access-token/` (`accessTokenStore`), `session-lost/`
(`sessionLostEmitter`), `api-client/` (the instance, `utils/attach-bearer`,
`utils/create-unauthorized-handler`), `refresh-session/`, `base-service/`.

`apps/web/src/features/auth/`: `index.tsx` (`AuthProvider`), `auth-service/`, `auth-query/` (the
session query options and its key), `hooks/` (`use-session`, `use-login-mutation`,
`use-register-mutation`, `use-logout-mutation`), `utils/` (`open-session`, `close-session`),
`auth-provider/`.

## Tasks

Commits on `my-410-web-session`; each `feat:` test first and committed with its code.

1. **Docs.** This plan, the spec and the decision `axios-base-service`, with their index lines
   (`docs:`).
2. **axios** in `apps/web` (`build:`).
3. **`BaseService` and the instance.** `api-client` with the `Bearer` interceptor,
   `accessTokenStore`, `BaseService`, the test helpers (the `Request` origin, a `fetch` handler
   stub, a request counter). Tests: `BaseService` (parsed value, a schema failure rejects, a non-2xx
   rejects), `Bearer` present and absent.
4. **Refresh on `401`.** `refreshSession` (Web Lock, one in-flight promise), `sessionLostEmitter`,
   the unauthorized handler, the `navigator.locks` stub. Tests: three parallel `401`s, a failed
   refresh, a repeat that gets `401` again, the refresh never refreshing itself, no refresh without
   a token, a late `401`, a repeated JSON body, the lock name.
5. **Session service and query.** `AuthService`, `sessionQueryOptions`, `useSession`, the three
   mutations and `openSession` / `closeSession`; `renderHookWithQuery` and an auth response fixture
   for the tests. Tests: the service (schemas, a failing answer), the session query (user, `null`),
   login and register (token and cache), logout (both cleared).
6. **Wire it.** `AuthProvider` in `Providers`: the start-up refresh and the session-lost listener;
   the default anonymous `fetch` stub in the setup. Tests: the provider (restores the user, sets
   `null` when the session is lost, unsubscribes).
7. **Docs.** `ai/map.md` (trimmed to stay at its limit), `ai/rules/react.md`, `ai/rules/testing.md`
   where the helpers are named, the `Providers` line of the web layers if it needs one (`docs:`).

## Verification

The checks of `AGENTS.md`. The orchestrator runs the browser check against its own API: open the app
with a valid cookie (one refresh call, the user restored), delete the access token to force a `401`
(one refresh call for the batch), and two tabs at once (no logout).
