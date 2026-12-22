# Password reset links

Spec for MY-432: `POST /api/v1/admin/users/:id/reset-link` and the public `GET` and `POST`
`/api/v1/password-reset/:token`. Why a link and not an email: decision `no-email-links-instead`.
Builds on `2026-12-05-server-admin.md` (the admin guard, the `404` for anyone else) and
`2026-12-05-invite-links.md` (a token shown once, stored as a hash).

## The link and the token

- The token is 32 random bytes in base64url; the database keeps only its SHA-256 hash. The token is
  in the answer of the admin route and nowhere else (not in a list, a log or an error); the web app
  builds `<its origin>/reset/<token>`.
- A link lives 24 hours and works once.

## `POST /api/v1/admin/users/:id/reset-link`

Only the server admin (anyone else, and everyone with no admin configured, gets `404` as on the
other admin routes). No body. `:id` that is not a uuid is `400`; an unknown account is `404`
`NOT_FOUND`.

`201` `{ "token", "expiresAt" }`.

- **A new link replaces the older ones.** The account's unused links are deleted in the same
  transaction as the new one is made, so one account has at most one live link and a lost link is
  replaced by asking again.
- **A banned account may get a link.** The reset changes the password only: the ban stays, so the
  account still cannot log in. Lifting it is the separate unban.
- The admin may make a link for their own account.

## `GET /api/v1/password-reset/:token`

Public, rate limited. `200` `{ "expiresAt" }` while the link is valid: known, not used, not expired.
It changes nothing.

## `POST /api/v1/password-reset/:token`

Public, rate limited. Body `{ "password" }`, 8 to 128 characters like every password: otherwise
`400` `VALIDATION_FAILED` with `details.password`, whatever the link is. `204` with no body: the
password is changed, the link is used and every session of the account is closed (the user logs in
again, on every device). The access tokens already issued live out their 15 minutes, as after a ban.

The link is single use under concurrency: the use is marked by one conditional update in the same
transaction as the password change, so of two parallel requests exactly one gets `204` and the other
the invalid answer.

## The invalid link

An unknown, an expired and a used link get the same answer on both routes: `404` `NOT_FOUND`,
message `Reset link not found`. The answer does not say which, and never carries the token.

A token longer than 128 characters is not a link of any state: both routes answer `400`
`VALIDATION_FAILED` with `details.token`, before the token is hashed or looked up, like the invite
routes.

## Limits

Both public routes: 10 requests per 15 minutes per client address; over it `429` `TOO_MANY_REQUESTS`
with `Retry-After`.

## Not in this change

The web screens (the admin button, `/reset/<token>`), the audit log, notifying the user.
