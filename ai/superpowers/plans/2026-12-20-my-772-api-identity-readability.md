# API: readability of identity, admin, workspaces, audit

**Goal:** MY-772. These modules copy fields by hand, route one scenario through a general method,
branch in controllers, wrap responses in controllers and hand a Prisma `where` across a module
border. Behavior stays the same: a refactor, no spec. The task has no open decision.

## Changes (each a `refactor:` commit with its tests)

1. **Reset links.** `PasswordResetService.createOwnLink(userId)` next to
   `createLink(adminId, userId)`, both over a private `create(request)`;
   `CONSOLE_AUDIT_DETAILS: AuditDetails` (its `'cli'` becomes `CONSOLE_AUDIT_SOURCE`) and
   `RESET_PAGE_PATH` live in the password-reset constants, `toResetUrl` in
   `password-reset.utils.ts`. `createAdminResetUrl` becomes
   `AdminAccountsService.createConsoleResetUrl` (the service owns `ConfigService`);
   `reset-url.utils.ts` is deleted, the console script and the specs take the service from the
   context. The names of the admin service: `userId` for the bare `id`, `bannedUser` /
   `unbannedUser`, `insertedLink`.
2. **Controllers only call.** `MembersService.removeMember` picks leaving or removing by the user id
   (`leave` and the private `remove` stay the two scenarios); the service returns `{ member }` and
   `{ workspace }` (`MemberResponse`, `WorkspaceResponse` of `packages/shared`), so no controller
   wraps a response or branches. `remove` and `transfer` of `WorkspacesService` take a named request
   (one destructured field at most), the slug search is `for…of` over `toSlugCandidates`.
3. **Cascade by ids.** `TaskCascadeService.clearAssigneeInProject` and `clearAssigneeInWorkspace`
   take ids over a private `clearAssignee(userId, tasks, actorId)`; the repository has the two
   selects and no `where` crosses the border. `ProjectGuestsService` calls the first; the members
   service the second. Named conditions and names in `MembersService` (`isBecomingGuest`,
   `isLeavingGuest`, outcomes).
4. **Auth.** `toPublicUser(row)` (`users.utils`) replaces the nine copied fields of `login`;
   `HTTP_CONTEXT_TYPE` and `LOGIN_EMAIL_KEY_PREFIX` in `auth.constants`; the bearer token is read by
   `toBearerToken` (`auth.utils`) with a guard instead of a ternary with `undefined`.
5. **The rest.** `Prisma.QueryMode.insensitive` instead of `'insensitive'` in `users.utils` and
   `members.utils`; the returns of `AuditService.findRowsInOrder` and `ProjectMembersService.list`
   are computed into a `const` first.

Each change starts with the changed spec, seen red, then the code.

One `docs:` commit last: `ai/skills/self-review.md` (a controller without branches; two scenarios
are two methods, `createOwnLink` as the example), `ai/rules/architecture/api.md` (values cross a
module border, never a Prisma `where`), `ai/map/` only where a name it lists changed, and this
plan's line in `plans/README.md`.

## Verification

The unit, e2e and integration specs of identity, admin, workspaces and audit stay green. By hand on
my own Postgres and Redis: the console reset link, the admin reset link, workspace create, update,
transfer, delete, member role change, leave and remove (other and self), the members list, both
audit lists, login and `me`, with the errors (400, 401, 403, 404, 409). `test:integration`, then
`pnpm verify` once, last.
