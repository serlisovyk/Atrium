# A repository layer, piloted on identity and audit

**Goal:** MY-675. Behavior does not change, so there is no spec: responses, error codes and the
order of every transaction (the theft of a refresh token, the one-time reset link) stay as they are.
`apps/api` only.

**Decisions:** `model-owner-services` and `transactions-through-run-transaction` (both stay in
force), `prisma-orm` (the "no repository layer" point changes: a new record says so).

## Author's answers (issue, 2026-12-13 and 2026-12-14)

- One repository per model, in the owner module, a provider of its module, not exported: a foreign
  module still calls the owner's service.
- The repository holds the Prisma queries. The service holds the access checks, the errors (`404`,
  `409`) and the mapping into the API response. A unique violation passes through the repository;
  the service catches it as it does today.
- Methods are named by the meaning of the query (`rotate`, `deleteOfUser`); there is no generic
  CRUD.
- No `@RunTransaction()` decorator: the service opens `this.prisma.runTransaction`; a repository
  reads `this.prisma.db` and so joins the transaction by itself.
- No unit tests on a repository: the integration tests on Postgres cover the queries; the e2e tests
  on the fake Prisma stay as they are and stay green.
- Names: `users.repository.ts` / `UsersRepository`, the same pattern for the rest. `*_SELECT`
  constants stay in `<module>.constants.ts`, the row types in `<module>.types.ts`; a repository file
  holds only its class. A service method that a foreign module uses stays a thin layer over the
  repository.

## Choices made in this plan

- **Pilot:** `UsersRepository` (`identity/users`), `RefreshTokensRepository` (`identity/sessions`,
  `refresh-tokens.repository.ts`), `PasswordResetLinksRepository` (`identity/password-reset`),
  `AuditEventsRepository` (`audit`). Each is a provider of its module and is not in the `exports`.
- **Services keep:** the unique and not-found catches (`UsersService.create`, `update`,
  `updateBan`), the dates (`new Date()` of a ban, of a rotation, of the expiry), the replay and
  theft decision of `SessionsService.rotate`, `hashToken`, the sum of audit rows in id order, the
  mapping. `this.prisma` stays in a service only for `runTransaction`; no service reads
  `this.prisma.db`.
- **Conditional writes move unchanged:** the `updateMany` that makes a rotation and a reset link
  one-time is one repository method each (`markRotated`, `markUsed`) and answers whether this call
  changed a row.
- **`audit.sql.ts` stays** as the builders of the `Prisma.Sql` fragments (its unit test stays); the
  repository runs them with `$queryRaw`. `users.utils` `toSearchFilter` stays a pure builder the
  repository calls.
- **Types and selects:** `ADMIN_USER_SELECT`, `USER_SUMMARY_SELECT`, `USER_ID_SELECT`,
  `PUBLIC_USER_SELECT`, `RESET_LINK_SELECT`, `AUDIT_EVENT_SELECT` stay in the `*.constants.ts` of
  their module, and the row types (`AdminUserRow`, `UserSummaryRow`, `AuditEventRow`, the page
  shapes, the raw id and count rows) and the input types in its `*.types.ts`; the repository file
  holds only the class. `index.ts` of the users feature keeps re-exporting the two row types foreign
  modules use.
- **Test setup:** a spec that builds a service from real providers adds its repository
  (`users.service.spec`, `task-timers.service.spec`, `time-entries.service.spec`).
- **Docs:** a new decision record; `scope.md` and `architecture/api.md` "Data access"; the file
  naming in `style/files-and-names.md`; a playbook in `ai/skills/` for moving a module; the API
  maps, the index of the plans.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `UsersRepository`; `UsersService` is a thin layer over it.
3. `refactor:` `RefreshTokensRepository`; `SessionsService` uses it.
4. `refactor:` `PasswordResetLinksRepository`; `PasswordResetService` uses it.
5. `refactor:` `AuditEventsRepository`; `AuditService` uses it.
6. `docs:` the decision record, the rules, the playbook, the maps, the indexes.

Every code commit builds, and the unit, e2e and integration tests pass before it.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres after
`prisma migrate deploy`, and a manual call of register, login, refresh (a replayed rotated token:
`401` and the sessions gone), logout, change password, the reset link, the ban and the audit list
against a server on its own port.
