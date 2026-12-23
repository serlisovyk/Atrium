# Plan: sign-in through Google in the API

Spec: `ai/superpowers/specs/2026-12-23-my-603-api-google-sign-in.md`. Records that hold:
`oauth-providers`, `passport-strategies`, `rate-limits-in-redis-fail-open`.

## Approach

`passport-google-oauth20` (decision of the author) as a second strategy in
`modules/identity/oauth/google/`, built by a factory only when both keys are set. The guard, the
service, the store and the repository stay as they are. No migration: the enum `oauth_provider`
already has `google`.

What both strategies need moves to `oauth.utils`: the shared options (client, callback URL, PKCE),
the check of an email and the fallback of a name. Each provider keeps its addresses, scope, schema
and reading of its answers. No base class: two strategies of a dozen lines each.

## What the package does not do

- Its `userProfile` has no timeout, puts the text of Google into its errors and drops nothing
  unverified: overridden with our `fetch` of `userinfo`, parsed by zod.
- Its default token and profile addresses are old ones: the addresses are ours, those of Google's
  discovery document.
- `oauth`, which exchanges the code, is replaced as for GitHub.
- `state` and PKCE come from `passport-oauth2`; `OAuthFlowStore` serves it unchanged.

## Steps, each test first

1. `packages/shared`, topic `oauth`: the schema and type of the list of providers.
2. Env `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, also in `.env.sample`, CI, `TEST_ENV` and the
   Playwright config.
3. The dependencies, the shared helpers, the strategy and its e2e specs over a fake Google at the
   level of `fetch`; an integration case on PostgreSQL.
4. `GET auth/oauth` with its OpenAPI and rate limit.
5. The privacy page.
6. Docs: the README of the API and of the root, the maps, the record and the security rules where a
   fact changed.

## Verification

Unit and e2e tests, the integration suite on own containers, curl against a local server with a fake
Google and a fake GitHub (a preload script replaces `fetch`, no production setting), `pnpm verify`.
