# Several server admins: `ADMIN_EMAILS`

Spec for MY-762.

## The variable

`ADMIN_EMAILS` replaces `ADMIN_EMAIL`: emails separated by a comma, no spaces around them. The whole
value is trimmed and lower-cased. The key is required; an empty value means there is no server
admin. A value that is not an email (an empty item, a space inside, a malformed address) stops the
start, and the message names `ADMIN_EMAILS`, never its value. An old `.env` with `ADMIN_EMAIL` and
no `ADMIN_EMAILS` stops at the first check: rename the line.

## Who is an admin

An account is a server admin when its email is in the list, compared in lower case as today.

- `GET /api/v1/auth/me` answers `isServerAdmin: true` for each listed account, `false` for the
  others.
- Every route of `/admin` answers `404` to an account that is not listed, to a caller with no
  account and to any caller when the list is empty; each listed account gets the same answers as the
  one admin did.

## Banning

`POST /api/v1/admin/users/:id/ban`:

- the admin's own id: `400` `CANNOT_BAN_SELF`, as before;
- another account of the list: `403` `CANNOT_BAN_SERVER_ADMIN`, nothing changes, no event;
- an unknown id: `404`; any other account: as before.

## Reset link

- `POST /api/v1/admin/users/:id/reset-link` for any account of the list: `403`
  `CANNOT_RESET_ADMIN_LINK`, as for the one admin before. Any other account works as before.
- `pnpm admin:reset-link <email>`: the email is required and must be in the list (compared in lower
  case). The link, its lifetime, its one use and the `reset_link_created` event with
  `details.source = "cli"` (actor and target are the account of that email) are as before. Without
  an email, with an email that is not listed, or with a listed one that has no account, it prints
  the reason to stderr and exits `1`; an empty list is the same error as an unlisted email.

## Not changed

Errors keep their envelope; the web app already reads `isServerAdmin`, so no screen changes.
