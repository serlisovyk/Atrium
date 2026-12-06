# Admin account guard

Spec for MY-477.

## No reset link for the admin

`POST /api/v1/admin/users/:id/reset-link` for the account whose email is `ADMIN_EMAIL` answers `403`
with the code `CANNOT_RESET_ADMIN_LINK`; no link is created and no event is logged. Any other account
works as before. The admin panel does not show the link button on the admin's own row.

## Console reset

`pnpm --filter @atrium/api admin:reset-link` makes a one-time link for the `ADMIN_EMAIL` account (the
same lifetime and one use as any link; older unused links of the account are removed), prints
`<WEB_URL>/reset/<token>` and exits `0`. `WEB_URL` is a required env of the API, the address of the web
app. Without `ADMIN_EMAIL`, or without such an account, it prints the reason to stderr and exits `1`;
without `WEB_URL` it stops at the env check and names it. There is no endpoint. The account log gets a
`reset_link_created` event with the admin as actor and target and `details.source = "cli"`. Using the
link clears the account's login counter.

## Login limit per email

Besides the limit per address (5 per 15 minutes), `POST /api/v1/auth/login` allows 10 failed attempts
per hour for one email, whatever the address; a successful login is not counted. The email is trimmed
and lower-cased; an email with no account has the same limit, so the answer does not tell whether an
account exists. Over the limit the answer is `429` with the same body and `Retry-After` as the address
limit, and the password is not checked.
