# Integration tests that count only their own data

**Goal:** MY-464: the API integration suite passes on every run, the first run on a fresh database
included, while the files run in parallel. No change a user sees, so no spec.

## Cause found

- **Two files, one email domain.** `auth/register-login` and `auth/refresh-logout` both use
  `@auth-integration.test`. `deleteTestData` deletes every user of the domain, and each file calls
  it in `afterAll` (the admin, audit and workspace files also in `beforeEach`). The file that ends
  first deletes the accounts of the one still running: `prisma.user.update` of a registered user
  then throws `P2025`, or a login answers `401` for an account that is gone. Reproduced by running
  the two files together in a loop: `refresh-logout` failed in about one run of ten with a
  `PrismaClientKnownRequestError` on its banned-account tests, which are its last and run when the
  other file is cleaning up. A first run on a fresh container is slow (cold connections, cold
  argon2), so the files end closer together.
- **Not the cause:** the rate limit (each file has its own in-memory throttler storage, emptied
  before each test), a ban cache (none exists), the refresh tokens.
- **Global reads.** `password-reset` counts the whole `password_reset_links` table; the paging test
  of `audit` compares the `total` of two requests on a log every file writes to, and the log is
  append-only since MY-460.

## Choices made in this plan

- **One email domain per integration file**, named after the file
  (`@register-login-integration.test`, `@refresh-logout-integration.test`). A guard spec,
  `email-domains.integration.spec.ts`, reads the integration specs and fails when two declare the
  same `EMAIL_DOMAIN` (red today: `auth` twice). A rule in `ai/rules/testing.md` says it.
- **No shared helper for the domain.** A constant per spec is what the files do now; the guard is
  enough.
- **`password-reset`**: the forbidden-caller test makes a link for a bystander of its own and counts
  the links of its two users, not the table.
- **`audit`**: the paging test keeps the checks that survive writes by other files: the total lies
  between the count of listed rows (`workspaceId: null`) before and after the requests (the log only
  grows), the second page holds one event and the total is larger than that page. It does not
  compare the page content: other files write dozens of events meanwhile. The `reset_link_created`
  and `password_reset` events get their own test (they were never in this file), read by the id of
  its own account.
- **Sweep of the other files.** `admin` reads through `searchTerm` of its own domain,
  `workspace-audit` by workspace, the others by ids of their own rows: checked, nothing else to
  change.
- **`apps/api/src` stays as it is.**

## Layout

- `apps/api/tests/integration/auth/*.integration.spec.ts`: the two domains.
- `apps/api/tests/integration/email-domains.integration.spec.ts`: the guard.
- `apps/api/tests/integration/password-reset.integration.spec.ts`, `audit.integration.spec.ts`.
- `ai/rules/testing.md`: an integration test reads and counts only its own data, with its own
  domain.

## Tasks

Commits on `my-464-integration-test-isolation`.

1. **Docs.** This plan and its index line (`docs:`).
2. **Own domain per file.** The guard spec, red, then the two domains (`fix:`).
3. **Own rows only.** `password-reset` and `audit` (`fix:`), the audit events of a reset link.
4. **Docs.** `ai/rules/testing.md` (`docs:`).

## Verification

The checks of `AGENTS.md`; `test:integration` three runs on `atrium-pg-my-464` (port 55464) and
three more, each on a new container.
