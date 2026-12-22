# Web Session

Spec for MY-410: how the web app knows the user and calls the API with an access token. The wider
behavior is in `2026-12-04-account-and-workspaces-design.md` ("Accounts and sessions"); the
endpoints are in `2026-12-05-login-access-token.md` and `2026-12-05-refresh-sessions.md`; why the
tokens are built this way is the decision `auth-tokens`, why the client is axios is
`axios-base-service`. There is no screen in this change: login and registration screens are MY-411,
protected routes and the logout button MY-412.

## What the app keeps

- **The access token** is a module variable of `shared/api`, outside React. It is never React state
  and never in `localStorage` or `sessionStorage`. A reload loses it; the refresh cookie restores
  it.
- **The user** is the data of one TanStack Query, the session query: `User` when signed in, `null`
  when anonymous. It is never `undefined` once the query has settled.

## Start

When the app mounts, the session query calls `POST /api/v1/auth/refresh` (the cookie travels with
it):

- `200`: the token is kept, the query holds the `user` of the answer.
- Anything else (`401` without a cookie, a network error, an answer that fails its schema): the
  query holds `null`. A failed start is not an error state: the person is anonymous.

The query is never stale and never retried on its own, so a window focus does not refresh again.

## Requests

Every request goes through one axios instance (`/api/v1`, `withCredentials`, the `fetch` adapter):

- With a token, it carries `Authorization: Bearer <token>`; without one, no header.
- An answer that is not 2xx rejects with the axios error; the body is not read as data.
- An answer that is 2xx is checked with the zod schema of the call; one that fails it rejects with
  the `ZodError`. A payload that fails its schema is an error, never data.

## A `401` and the refresh

A request that carried a token and got `401` with the code `UNAUTHORIZED` (the token is rejected) is
refreshed and repeated once:

1. All requests that get `401` while a refresh is running wait for that one refresh: three parallel
   `401`s make one `POST /auth/refresh` and three repeated requests.
2. A request whose `401` arrives after the token has already been replaced does not start another
   refresh: it is repeated with the new token.
3. The repeated request carries the new token. If it gets `401` again it rejects: there is no second
   refresh and no loop.
4. A request that carried no token, or got a `401` with another code (`INVALID_CREDENTIALS` for a
   wrong password), is not refreshed; its error goes to the caller as it is. A `401` that arrives
   after the session is already lost (no token) rejects without a repeat.
5. The refresh request is sent by a client without these rules, so it can never trigger itself.

If the refresh fails for any reason, the token is cleared, the **session lost** listeners are called
and every waiting request rejects with its own `401` error. The auth feature listens and sets the
session query to `null`; the screens of MY-412 will react to that by going to the login screen.

## Tabs

Tabs of one browser share the cookie, so the refresh runs under the Web Lock `atrium-refresh`
(`navigator.locks`): a tab that gets `401` while another refreshes waits for the lock, then
refreshes itself with the cookie the first tab has just received. The two never send the same cookie
at the same moment; the API's 10-second window is the second guard (`auth-tokens`). Memory-only
tokens are not shared between tabs: each tab ends with its own valid access token.

## Login, registration, logout

- Login and registration (`POST /auth/login`, `POST /auth/register`) answer `{ accessToken, user }`:
  the token is kept and the session query is set to the user.
- Logout (`POST /auth/logout`, `204`) clears the token and sets the session query to `null`. If the
  request fails, nothing is cleared: the server session is still open.
- `GET /auth/me` is in the service for the screens that need it; nothing calls it yet.

## Notes

- axios' `fetch` adapter maps `withCredentials: true` to `credentials: 'include'`, so the cookie is
  sent with or without the dev proxy.
- Web Locks are in every evergreen browser; the code uses them directly. jsdom has none, so the test
  setup installs a small stub with the same one-at-a-time behavior.

## Not in this change

Screens, protected routes, the logout button, clearing other queries on logout, a cross-tab sign-out
signal, error text by code (`errors-translated-by-code`).
