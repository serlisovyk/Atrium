# The axios instance, the token in Zustand, a refresh without a Web Lock

Date: 2026-12-05 · Status: accepted

## Context

`axios-base-service` put the access token in a hand-written module variable, told the screens about a
lost session through a small emitter, and ran the refresh under a Web Lock. The author's review of
that code found it strange and heavy for the job.

## Decision

- What stays from `axios-base-service`: one axios instance in `shared/api` (`/api/v1`,
  `withCredentials`, the `fetch` adapter), a `BaseService` whose methods validate the answer with the
  shared zod schema, the `Bearer` header and the refresh on `401` as interceptors, each request
  repeated once.
- The instance is `API` (`axios.instance.ts`); `axios.interceptors.ts` installs the `Bearer` header and
  the `401` handling on it.
- The access token lives in the Zustand store `useAuthStore` of `shared/api`. The interceptors and the
  refresh read and write it with `getState()` outside React; `useAccessToken()` reads it in a component.
- `refreshAccessToken()` keeps one in-flight promise, so parallel `401`s send one refresh. A failed
  refresh calls `clear()`. There is no Web Lock and no emitter: `useSession` shows `null` while the
  token is `null`, so the session turns anonymous in every screen by itself.

## Consequences

- Fewer parts: no module variable, emitter or lock, and no Web Locks stub in the tests.
- Two tabs may refresh at once. The API's 10 second replay window for a rotated refresh token
  (`auth-tokens`) lets the second answer succeed, so there is no logout.
- The cached user is not rewritten when the token is lost; it is only hidden by `useSession`.
- Rejected: keeping the Web Lock (a browser API and a test stub for a case the replay window covers);
  keeping the emitter next to the store (a second channel for what the store already says).
