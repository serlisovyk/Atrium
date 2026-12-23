# Plan: sign-in through GitHub in the API

Spec: `ai/superpowers/specs/2026-12-23-my-602-api-github-sign-in.md`. Records that hold:
`own-jwt-auth`, `auth-tokens`, `rate-limits-in-redis-fail-open`, `account-deletion-removes-the-row`.
A new record states what changes about OAuth.

## Approach

Passport, by the decision of the author: `@nestjs/passport`, `passport`, `passport-github2` and
`@types/passport-github2`. No Passport sessions and no `express-session`.

- `modules/identity/oauth` owns `oauth_accounts`. It opens a session through `SessionsService` and
  creates a user through `UsersService`. It imports their modules and only plain things of
  `identity/auth` (`setRefreshCookie`, `Public`), so `auth` does not depend on it: no cycle. The JWT
  guard is not touched.
- Passport does the redirect, `state`, PKCE and the reading of the return. A provider is one
  strategy (`GithubStrategy`) that turns its answers into one `OAuthProfile`; what follows
  (`OAuthService`) knows no provider.
- `OAuthGuard` serves `GET auth/oauth/:provider` and `.../callback`: `404` for a provider that is
  not set up, else `AuthGuard(provider)` with `session: false`; a failure becomes an error code
  instead of a `401`. The result goes to `request.oauthOutcome`, never to `request.user`.
- A second provider is a strategy, its factory in the module and a line of the enabled providers.

## What the packages do not do

- `passport-github2` parses `/user/emails` without `try` and takes the primary email without looking
  at `verified`: `userProfile` is overridden with two `fetch` calls parsed by zod.
- `oauth`, which exchanges the code, has no timeout and puts the body of GitHub into its errors: the
  exchange is replaced by a `fetch` with a timeout and our own errors.
- Its state stores need a session: `OAuthFlowStore` keeps `state` and the verifier in the cookie and
  compares in constant time.
- A return without `code` and `error` would start a new redirect: the guard refuses it first.
- A strategy cannot be built without a client id: without keys none is built.

## Steps, each test first

1. `packages/shared`, topic `oauth`: providers, error codes, the params and query schemas.
2. Migration `create_oauth_accounts`: the table, the enum, `users.password_hash` nullable. A
   password check for an account without one: `PasswordsService` of `identity/users` verifies a
   dummy hash and answers `false`, used by login, the password change and the account deletion.
3. Env `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`: keys stay, both empty means off, one alone stops
   the start.
4. The dependencies and the module, its e2e specs over a fake GitHub at the level of `fetch`, a unit
   spec of the guard, an integration spec for the races and the constraints.
5. Docs: the record, security rules, the maps, the README of the API, the privacy page (a new
   cookie).

## Races

The database decides. Creating the user and its link is one transaction. A unique violation (the
email, or the provider's user id) rolls it back; the flow then reads the link again: it exists after
a twin request, so it signs in; it does not, so the email is taken.

## Passwords

A reset link for an account without a password works as any other and sets its first password: the
admin vouches for the person, and it is the way in if GitHub is lost. No code.

## Verification

Unit and e2e tests, the integration suite, a migration on an empty database and on one with rows
with the drift check, curl against a local server with a fake GitHub (a preload script replaces
`fetch`, no production setting), `pnpm verify`.
