# Admin account guard

**Goal:** MY-477: the server admin's account cannot be taken over through a reset link made in the
admin panel, a locked-out admin has a console way back in, and a login is limited per email as well
as per address. Behavior: the spec of the same name. Reset links are
`2026-12-05-password-reset-links.md`, the admin is `2026-12-05-server-admin.md`.

**Decisions:** none reversed (`no-email-links-instead` stays: the script prints the link, no email).
No new record: the per-email counter lives in the memory of the API process, like the per-address
one.

## Author's decisions

1. Script audit entry: `reset_link_created`, the admin as actor and target,
   `details: { source: "cli" }`. No migration (`audit_events.actor_id` stays `NOT NULL`).
2. Web address: a required env `WEB_URL` with no default (a value that differs per deployment),
   written inline in `envSchema` with the trailing slash removed. The script takes the address only
   from it and prints `<WEB_URL>/reset/<token>`.
3. Per-email limit: in memory, key `login-email:<normalized email>`, 10 failed attempts per hour.
   Only failed attempts count: the counter is checked before the password is verified (a blocked
   email answers `429` without touching the password) and incremented only when the login fails, for
   a wrong password and an unknown email alike. A successful login never counts and never clears. A
   successful reset by link (so a link made by the script too) clears the counter of that email.
4. A 12-character minimum for the admin's password was considered and dropped as unneeded: the
   admin's password follows the same rules as everyone's.

## Choices made in this plan

- **403 for the admin's link.** New `ERROR_CODE.CANNOT_RESET_ADMIN_LINK` in `packages/shared`,
  checked in `AdminService.createResetLink` by the target's email (`isServerAdminEmail`) before the
  link is made: a `ForbiddenException` with the code, like `banUser` and `CANNOT_BAN_SELF`.
- **Script.** `apps/api/src/scripts/admin-reset-link.ts` (the entry) and `createAdminResetUrl` in
  `modules/admin` (the testable part, with `AdminService.createConsoleResetLink`), run by
  `pnpm --filter @atrium/api admin:reset-link` (built by `nest build`, started with
  `node --env-file-if-exists=.env`, like `start`). It builds the Nest application context without
  HTTP (`NestFactory.createApplicationContext`), reads `ADMIN_EMAIL` and `WEB_URL` from the
  validated config, finds the account, calls `PasswordResetService.createLink`, prints the link and
  exits `0`; a missing `ADMIN_EMAIL` or account prints one clear line to stderr and exits `1`.
- **Rate limit by email.** `FailureLimiter` in `common/throttler`, an in-memory map of failure times
  per key, used by `AuthService.login`: `assertBelowLimit` before the password is verified,
  `recordFailure` when the login fails, `clear` after a reset by link. It throws
  `TooManyFailuresException` (a `ThrottlerException`: the same `429` and message as
  `ThrottlerGuard`), and the login controller adds `Retry-After`. The key is `login-email:<email>`;
  the email is already trimmed and lower-cased by the request schema. It does not sit on
  `ThrottlerStorage`, whose interface only offers `increment`: it cannot read a count without adding
  a hit nor clear a key, and the rule (count only failures, clear on reset) needs both. The counter
  is per process and lost on restart.
- **Env rules.** `WEB_URL` is the first variable with no default because it differs per deployment;
  `ai/rules/architecture.md` says so, and that each variable's rule is written inline in
  `envSchema`.

## Layout

- `packages/shared`: `ERROR_CODE.CANNOT_RESET_ADMIN_LINK`.
- `apps/api`: `admin` (the 403, the console link), `auth` and `common/throttler` (the email limit),
  `password-reset` (the counter clear), `scripts/` (the console reset), `common/config` (`WEB_URL`),
  the `package.json` script, `.env.sample`, the test env helpers and the Playwright and CI env that
  start the API, OpenAPI docs of the changed answers (`403`, `429`).
- `apps/web`: no button on the admin's own row (`isOwn`).
- Docs: `README.md` (script, env, features), `ai/map.md`, `ai/map/api.md`,
  `ai/rules/architecture.md`, `ai/rules/security.md`, this plan and the spec with their indexes.

## Tasks

Commits on `my-477-admin-account-guard`, each with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **No link for the admin.** Error code, the check, the web row (`feat:`). Test first: `403` for
   the admin, the link for a normal user as before; the admin row has no link button.
3. **Login limit per email.** Limiter, the clear on reset (`feat:`). Test first: the 11th attempt on
   one email from other addresses is `429`, an unknown email has the same limit, successful logins
   are not counted, a reset clears the counter.
4. **Console reset.** `WEB_URL`, the script and its service function (`feat:`). Test first: the env
   (required, no trailing slash), a working link, an audit entry, a missing admin fails.
5. **Docs.** README, maps, rules (`docs:`).

## Verification

The checks of `AGENTS.md` plus `pnpm --filter @atrium/api test:integration`. The controller calls
the endpoints with curl (the `403`, the eleventh login) and runs the script against a throwaway
server and database.
