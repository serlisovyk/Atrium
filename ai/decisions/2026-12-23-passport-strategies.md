# A person gets in over HTTP through a Passport strategy

Date: 2026-12-23 · Status: accepted

## Context

The access token was checked by an own guard over `JwtService`. Sign-in through GitHub and Google is
built on Passport strategies, and every way in should look the same: one strategy per way.

## Decision

- Passport, through `@nestjs/passport`, is how a person gets in over HTTP: the access token
  (`passport-jwt`, `JwtStrategy` behind the global `JwtAuthGuard`), GitHub and Google next (decision
  `oauth-providers`).
- `session: false` everywhere: no `express-session`, no `serializeUser`. The tokens stay as in
  `auth-tokens`.
- Login by password stays in `AuthService`, without `passport-local`: it is a validated route with
  its own rate limits and one answer for every failure.
- The sockets have no HTTP request and keep `JwtService`, which also issues the tokens. A payload is
  parsed in one place for both.
- Personal access tokens and MCP are not touched: their check is that of `@nestjs/mcp`.
- Own code stays around the library: the header rule, the parsing of the payload, the deleted users
  and the answers.

## Consequences

- A new way in is a strategy and a guard of its own, not another branch of the global one.
- The packages of the providers are rarely released, so a weak spot of theirs is covered by own
  code, not by waiting for an update.
- A strategy registers itself by name in the one `passport` instance of the process: in a test that
  builds several apps, the last one built serves them all.
- Rejected: keeping the own guard beside Passport for the providers (two shapes of one thing);
  `ExtractJwt` of `passport-jwt` (it accepts words after the token and several spaces, the rule of
  the API does not).
