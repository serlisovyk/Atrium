# The design of the auth tokens

Date: 2026-12-05 · Status: accepted

## Context

`own-jwt-auth` promised a record of the token lifetimes, the cookie, CSRF protection and reuse
detection. The web app is a SPA on its own origin that talks to the API through a proxy.

## Decision

- **Access token:** a JWT, HS256 pinned on sign and verify, 15 minutes (`ACCESS_TOKEN_TTL`), signed
  with `JWT_ACCESS_SECRET`. The web app keeps it in memory only; the guard never reads the database.
- **Refresh token:** 32 random bytes in base64url, stored as a SHA-256 hash, not argon2: 256 bits of
  entropy cannot be guessed, so a slow hash adds nothing, and the unique hash gives a direct lookup.
  It lives 30 days from every issue (sliding), so an active device stays logged in.
- **Session:** a chain of tokens with one `sessionId`, one chain per login or registration.
- **Cookie:** `atrium_refresh`, `HttpOnly`, `SameSite=Strict`, path `/api/v1/auth`, 30 days,
  `Secure` only in production so development and tests work over plain http.
- **CSRF:** `SameSite=Strict` alone, no custom header, no `Origin` check. The browser never sends the
  cookie on a cross-site request. A forged refresh cannot read its response (CORS) and sets the new
  cookie in the victim's own browser; a forged logout only logs the user out.
- **Rotation:** every refresh marks the token rotated and issues a successor in one transaction;
  the conditional update lets only one of two concurrent refreshes rotate it.
- **Reuse:** a rotated token replayed within 10 seconds is two tabs or a lost response: the session
  stays and the replay gets another successor, while the first one stays valid. After 10 seconds it
  is theft: every session of the user is deleted and the answer is `401`.

## Consequences

- Stealing a token is detected at the owner's next refresh at the latest; the access token of the
  thief lives out its 15 minutes.
- During the 10 seconds a thief who replays a token wins one successor; accepted for not logging out
  a user who opened two tabs.
- A session lives until its last token expires or logout; expired rows pile up until a cleanup task.
- Rejected: a custom CSRF header or an `Origin` check (a second defense for a cookie that is already
  strict); returning the same successor in the window (the first response is not stored, only its
  hash); a long-lived access token (a stolen one could not be revoked).
