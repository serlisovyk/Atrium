# Sign-in through a provider: Passport strategies, no linking by email

Date: 2026-12-23 · Status: accepted

## Context

People may sign in through GitHub now and through Google next. A provider proves who someone is at
the provider; Atrium still issues its own tokens. The author chose Passport for the providers, so
the protocol is not written by hand. Emails are not confirmed at registration here.

## Decision

- A provider is a Passport strategy (`passport-github2` for GitHub) on an `AuthGuard`, without
  Passport sessions (decision `passport-strategies`). It turns its answers into one `OAuthProfile`;
  accounts, refusals, the session and the redirects are common code that knows no provider.
- `state` and the PKCE verifier are kept by our own store in a short-lived `httpOnly` cookie: the
  stores of `passport-oauth2` need a session.
- The strategy reads the profile itself (`userProfile`), and the exchange of the code is our
  `fetch`: `passport-github2` throws outside any promise on a broken emails answer and takes an
  unverified primary email, and `oauth` has no timeout and keeps the body of the answer in its
  errors.
- An email that already has an account is **not** linked: the sign-in is refused and the person uses
  the password. Whoever registered that email never proved it is theirs, so linking would let one
  person into the account of another. Linking belongs to the signed-in person, in the account.
- OAuth sign-in through GitHub and Google is in scope; SSO is still not. This replaces the point
  about OAuth of `own-jwt-auth`.

## Consequences

- An account may have no password: login and every password check answer it as a wrong password.
- A new provider is a strategy, its env keys and its line in the enabled providers.
- Rejected: our own OAuth code (less code of others, but more protocol of ours to maintain);
  `express-session` (a second session store for ten minutes of one value); an auth service.
