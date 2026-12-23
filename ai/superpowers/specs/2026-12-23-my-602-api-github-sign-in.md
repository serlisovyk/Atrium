# Sign-in through GitHub

## Routes

Both are public, limited per client address like a login, and answer `404` for a provider that is
unknown or not set up (no keys, or `google` for now).

`GET /api/v1/auth/oauth/github` answers `302` to GitHub with `client_id`, `redirect_uri`
(`<WEB_URL>/api/v1/auth/oauth/github/callback`), `scope` `read:user user:email`, `state` and an S256
PKCE challenge. It sets the cookie `atrium_oauth` with the state and the verifier: `HttpOnly`,
`SameSite=Lax` (the way back is a cross-site navigation), `Secure` in production, path
`/api/v1/auth/oauth`, 10 minutes.

`GET /api/v1/auth/oauth/github/callback` always clears that cookie and answers `302`:

- success: the refresh cookie of a login, to `<WEB_URL>/`, where the app restores the session;
- failure: to `<WEB_URL>/login?error=<code>`.

No token is ever in a URL, and nothing from the request chooses the target.

## Who signs in

1. A link with this GitHub user id exists: its account, unless banned. The email is not compared.
2. Else GitHub's email that is both primary and verified is required.
3. An account with that email exists: refused, nothing is linked.
4. Else a new account without a password, linked: the name of the profile, else the login, cut to
   the limit of a name; language and settings as at registration.

## Error codes (`OAUTH_ERROR_CODE`)

| Code                   | When                                                           |
| ---------------------- | -------------------------------------------------------------- |
| `INVALID_STATE`        | no cookie, or `state` missing or different                     |
| `DENIED`               | the person refused at GitHub; `state` is not checked here      |
| `EMAIL_NOT_VERIFIED`   | no primary verified email that the app accepts                 |
| `EMAIL_TAKEN`          | an account with this email exists                              |
| `BANNED`               | the linked account is banned                                   |
| `PROVIDER_UNAVAILABLE` | GitHub is down, slow, answers another error or an unknown body |

## Accounts without a password

Login answers `401 INVALID_CREDENTIALS`, the password change and the account deletion answer
`400 WRONG_PASSWORD`, each after the same work as for a wrong password. A reset link sets the first
password.

## Passport

The two routes run the Passport strategy of the provider without a Passport session. Its failures
never answer `401` or JSON: they are the redirects above. Nothing of an answer of GitHub reaches the
log or a URL; a request to GitHub is given up after 5 seconds.

## Configuration

`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`: both set or both empty.

## Out of scope

Google, the web buttons, linking and unlinking from the account, an audit event, an MCP tool.
