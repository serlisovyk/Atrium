# API Race and Database Error Tests

**Goal:** MY-448: tests for the API branches that no test reaches: a row that changed between the
check and the write, and a database error that is not a unique violation. No behavior change, so no
spec.

**Decisions:** `api-tests-outside-src`, `tests-commit-with-code`; no new record.

## Findings

`pnpm --filter @atrium/api test:coverage` on `main` (550 tests) leaves these uncovered; each line is a
task below.

| Where                                   | Branch                                                 |
| --------------------------------------- | ------------------------------------------------------ |
| `invites.service` `revoke`              | `updateMany` answers `count: 0`                        |
| `members.service` `remove`              | `deleteMany` answers `count: 0`                        |
| `password-reset.service` `reset`        | `updateMany` of the link answers `count: 0`            |
| `users.service` `update`, `updateBan`   | a database error that is not `P2025` is rethrown       |
| `workspaces.service` `update`, `insert` | a database error that is not `P2002` is rethrown       |
| `getCurrentWorkspace`                   | no workspace on the request                            |
| `toFieldErrors` in `errors.utils`       | a validation exception whose cause is not a `ZodError` |
| `auth.controller` `refresh`             | an error that is not `UnauthorizedException`           |
| `PrismaService.isDatabaseUp`            | the real `SELECT 1` and its failure (always mocked)    |
| `sessions.service` `rotate`             | `storedToken.rotatedAt ?? now` (open question below)   |

`users.service` `create` already has its unknown error test (`register` answers `500` without the
cause). The unknown error code is `INTERNAL`, the code `toErrorCode` and the filter use.

## Author's decision: `rotatedAt ?? now`

The author chose to cover it and keep the code (2026-12-06).

`rotatedAt` is `DateTime?`, so the type needs the fallback. Is the fallback reachable? The token is read
by `findUnique` and then claimed by `updateMany ... rotatedAt: null`. Under read committed another
refresh can claim the row between the two, so `count` is `0` while the copy that was read still has
`rotatedAt: null`. Then `?? now` means "rotated just now": inside the reuse window, so the request
gets a session like the other concurrent refresh, not a `401` and not a revoked session.

- **Chosen: cover it, keep the code.** The branch is the answer to a real race and its
  consequence (a legitimate double refresh is not treated as theft) is worth a test. An e2e test makes
  the fake `updateMany` answer `count: 0` for a row that still has `rotatedAt: null`, expects `200`.
  Mutation: `?? now` to `?? new Date(0)` makes it a theft and the test gets `401`.
- Alternative: remove it. Throw or treat the `null` as not stolen (`isReplay && rotatedAt !== null && ...`).
  The same behavior in an explicit form, but it changes service code for no gain, and that needs a
  manual run against the API.
- Alternative: leave it uncovered. Breaks the goal of no uncovered line.

## How the tests are written

- Races: e2e on the fake Prisma (`createTestApp`, `seed`, `sendAs`). The fake answers by
  `mockImplementationOnce` on `updateMany` / `deleteMany`: it either returns `{ count: 0 }` at once
  or first applies the competing change (the link revoked, the member removed, the role changed) and
  then returns `{ count: 0 }`. Expected: `404`, the row as the competitor left it.
- Unknown database errors: `mockRejectedValueOnce(new Error('connection lost'))` on the delegate.
  Expected: `500`, code `INTERNAL`, the text not containing the cause; for a unique-violation-only
  path the answer is not `409`.
- `getCurrentWorkspace` and `toFieldErrors`: unit, in `workspaces.utils.spec.ts` and
  `errors.utils.spec.ts` (pure functions).
- `isDatabaseUp`: the `system` e2e keeps the real `PrismaService` and spies its `$queryRaw` instead of
  `isDatabaseUp` for two new cases.
- The tests cover existing code, so they pass at once: each is proven by breaking its branch and seeing
  it fail (a mutation check), recorded in the report. The spec files stay under 400 lines; a file that
  would cross it splits by endpoint.

## Tasks

Commits on `my-448-api-race-tests`.

1. **Docs.** This plan with its index line (`docs:`).
2. **Races.** Invite revoke, member removal, password reset link (`test:`).
3. **Database errors.** Users, workspaces, refresh route, `isDatabaseUp` (`test:`).
4. **Units.** `getCurrentWorkspace`, `toFieldErrors` (`test:`).
5. **`rotatedAt ?? now`.** Covered, code unchanged (`test:`).
6. **Docs.** `ai/rules/testing.md` only if a rule changes; none is expected.

## Verification

- A mutation per test: break the branch, see the test fail, restore.
- `test:coverage` of the API shows no uncovered line except `main.ts`.
- The checks of `AGENTS.md`; `test:integration` on its own container.
