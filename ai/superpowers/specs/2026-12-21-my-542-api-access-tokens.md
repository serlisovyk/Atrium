# Personal access tokens

**Behavior change (API contract).** A user creates long-lived personal tokens for AI clients (Claude
Desktop, Cursor), each limited to the scopes the user picked. The author's decisions (2026-12-09 and
2026-12-21): no own OAuth server; a token never gives more than the user's own role; `lastUsedAt`
moves at most once a minute; a password change and `logout-all` do not revoke tokens.

## API

All routes need a normal JWT (`401` without one) and touch only the caller's own tokens. A token
`atr_…` is **not** a credential for any of them.

| Route                                      | Body                          | Answer                                          |
| ------------------------------------------ | ----------------------------- | ----------------------------------------------- |
| `POST /api/v1/account/access-tokens`       | `{ name, scopes, expiresAt }` | `201` `{ token, accessToken }`                  |
| `GET /api/v1/account/access-tokens`        | query `page`, `pageSize`      | `200` `{ accessTokens, total, page, pageSize }` |
| `DELETE /api/v1/account/access-tokens/:id` | —                             | `204`                                           |

- `name`: trimmed, 1 to 100 characters. `scopes`: a non-empty list of distinct values of
  `ACCESS_TOKEN_SCOPE` (`account`, `workspaces`, `members`, `projects`, `tasks`, each as `:read` and
  `:write`). `expiresAt`: an ISO date-time in the future, or `null` for a token without an expiry
  (the field is required).
- `POST` answers with the secret `token` (`atr_` and 43 random characters) **once**; the database
  keeps only its SHA-256 hash and the first 12 characters as `prefix`. `accessToken` is the list
  item (below).
- A list item: `id`, `name`, `prefix`, `scopes`, `expiresAt`, `lastUsedAt`, `revokedAt` (all three
  nullable), `createdAt`. Never the secret or the hash. The list holds every token of the caller,
  revoked and expired ones included, newest first.
- `DELETE` sets `revokedAt`; a token already revoked answers `204` again and writes nothing. A token
  of another user and an unknown id answer `404`.
- `400` (error envelope, `details` per field): an empty or too long `name`, no `scopes`, an unknown
  or repeated scope, an `expiresAt` in the past or not an ISO date, a missing `expiresAt`, a
  malformed `:id`. Nothing is saved.
- An audit event of the account (no workspace) in the transaction of the change:
  `access_token_created` and `access_token_revoked`, `details: { name }`.

## Using a token

- `AuthGuard` still waits for a JWT: a REST request with `Authorization: Bearer atr_…` answers
  `401`, on every route.
- `AccessTokensService.findActive(token)` is for the future MCP endpoint: it answers the token's
  `id`, `userId` and `scopes`, or `null` for an unknown, revoked or expired token or one whose user
  is banned. It moves `lastUsedAt` to now when the stored value is empty or older than a minute, and
  not otherwise.
- A token lives until it is revoked or it expires: a password change, a reset and `logout-all` do
  not touch it. Deleting the user deletes their tokens.

## Not in this task

The page of tokens in the web and the MCP endpoint (MY-543, MY-544); limiting a token to given
workspaces.
