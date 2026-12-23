# MY-870: the JWT check through Passport

A refactoring of the API, no behaviour changes, so there is no spec. Records: `own-jwt-auth`,
`auth-tokens`, `access-token-session-id`, `account-deletion-removes-the-row`.

## Changes

1. Dependencies of `apps/api`: `@nestjs/passport`, `passport`, `passport-jwt`, and
   `@types/passport-jwt` for development. The lockfile only grows.
2. `identity/auth/jwt.strategy.ts`: `JwtStrategy` over `passport-jwt`, registered as `jwt`. The
   secret from the config, `HS256` only, expiry checked. `validate` parses the payload, refuses a
   deleted user and returns `AuthUser`. Its options are built in `jwt-strategy.config.ts`.
3. `auth.guard.ts` becomes `jwt-auth.guard.ts`: `JwtAuthGuard extends AuthGuard('jwt')`,
   `session: false`. Non-HTTP contexts pass, `@Public()` passes, `@OptionalAuth()` swallows only the
   `401`, every refusal is the same `401` with `UNAUTHORIZED_MESSAGE`.
4. The token is taken by the current rule (`toBearerToken`): `ExtractJwt` of `passport-jwt` also
   accepts trailing words and several spaces.
5. `toAccessTokenClaims` in `auth.utils.ts` is the one parsing of a payload, used by the strategy
   and by `readAccessToken` of the sockets. `verifyAccessToken` is left without users and is
   removed.
6. Docs: the decision `passport-strategies`, the pointer in `own-jwt-auth`, the map of the API and
   the security rules where they name the guard.

## Verification

- `tests/e2e/identity/auth/guard.e2e.spec.ts` with what the current tests miss, green on the current
  guard before the change.
- The unit, e2e and integration tests with their expectations untouched.
- By hand with curl and a socket, the same calls on a server of `main`, the answers compared.
- `pnpm verify`.
