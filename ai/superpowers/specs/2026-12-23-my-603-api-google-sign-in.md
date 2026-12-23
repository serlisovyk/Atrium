# Sign-in through Google

Extends `2026-12-23-my-602-api-github-sign-in.md`: everything there about accounts, refusals, the
session, the redirects, the state cookie and the rate limit of the two provider routes holds for
`google` as it does for `github`. Below is only what differs, and the list of providers.

## Routes

`GET /api/v1/auth/oauth/google` answers `302` to Google with `client_id`, `redirect_uri`
(`<WEB_URL>/api/v1/auth/oauth/google/callback`), `scope` `openid email profile`, `state` and an S256
PKCE challenge.

`GET /api/v1/auth/oauth/google/callback` behaves as the GitHub one.

Without the Google keys both routes answer `404`.

## Who signs in

The profile is read from Google's `userinfo` with the access token; `id_token` is not parsed.

1. The id of the account at Google is `sub`.
2. The email counts only when `email_verified` is `true`; anything else, a missing email included,
   is `EMAIL_NOT_VERIFIED` for a new person.
3. The name is `name`; without one, or blank, the part of the email before `@`.
4. An account with that email exists, also one that signs in through GitHub: `EMAIL_TAKEN`.

`PROVIDER_UNAVAILABLE`: Google is down, slow, answers an error or a body without `sub`.

## The list of providers

`GET /api/v1/auth/oauth` is public and answers `200`:

```json
{ "items": ["github", "google"] }
```

`items` holds the providers that have keys, `github` before `google`; with no keys it is empty.
Limit: 20 requests per minute per client address, then `429` with `Retry-After`: the web app asks on
every opening of a sign-in screen.

## Configuration

`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: required keys, both set or both empty.

## Privacy page

Names Google beside GitHub as a source of data, in both languages.

## Out of scope

The web buttons, linking and unlinking from the account, an audit event, an MCP tool.
