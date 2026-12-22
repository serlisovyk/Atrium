# Web Queries Layer Plan

**Goal:** the TanStack Query code of `apps/web` becomes one `queries/<name>.queries.ts` file per
feature whose hooks return ready values (`{ login, isLoading }`,
`{ user, isLoading, isError, refetch }`), and every query key comes from one constant,
`API_QUERY_KEYS`.

**Spec:** none: screen behavior does not change, the existing tests pin it. Branch
`my-452-web-queries-layer`, issue MY-452. Author decisions (2026-12-05) are in the issue and are
final: services and `BaseService` stay as they are; one queries file per feature; hooks return
values, named `use<Name>Query` / `use<Name>Mutation`, the loading flag is `isLoading`;
`API_QUERY_KEYS` is a class in `shared/config` like `ROUTES` and `API_ROUTES`, keys are plain arrays
without `as const`; a `queryOptions` object exists only where the router also loads the query; a
blank line follows a hook call. Two points the issue leaves to this plan are answered in «Open
points» below.

## `API_QUERY_KEYS`

`shared/config/api-query-keys.config.ts`, exported from `shared/config`. The values are the keys in
use today, so the cache shape does not change; a nested key is built from its parent, so removing
`workspace(slug)` also removes `members(slug)` and `invites(slug)`, as now.

| Member            | Value                             | Used by                                                  |
| ----------------- | --------------------------------- | -------------------------------------------------------- |
| `SESSION`         | `['session']`                     | session query, `openSession`, `closeSession`, account    |
| `ACCOUNT`         | `['account']`                     | account query, account update                            |
| `WORKSPACES`      | `['workspaces']`                  | workspaces list, create, update, delete, leave, transfer |
| `workspace(slug)` | `['workspace', slug]`             | workspace load, update, delete                           |
| `members(slug)`   | `[...workspace(slug), 'members']` | members query, role, remove, transfer                    |
| `invites(slug)`   | `[...workspace(slug), 'invites']` | invites query, create, revoke                            |

`SESSION_QUERY_KEY` and `shared/session/constants/` are deleted; `shared/session` keeps the store
and `useAccessToken`. A spec of the config pins the nesting (`members(slug)` starts with
`workspace(slug)`) and the values, written first.

## Shape of the hooks

A query hook returns the value under a domain name, `undefined` until loaded (a list is not
defaulted to `[]`, so a component can tell loading from empty), plus `isLoading` (the query's
`isPending`), `isError` and `refetch`. A mutation hook returns the action under a verb name plus
`isLoading`; one the screen shows a failure of also returns `isError`. A hook with a `slug` argument
takes the slug of the screen's workspace. Errors of form mutations travel through the returned
promise to `Form`, as now.

### auth: `features/auth/queries/auth.queries.ts`

| Export                   | Returns                                                                |
| ------------------------ | ---------------------------------------------------------------------- |
| `sessionQueryOptions`    | stays shared: `readSession` (router guards) and the hook use it        |
| `useSessionQuery()`      | `{ user: User \| null, isLoading }` (`null` while the token is absent) |
| `useLoginMutation()`     | `{ login: (LoginRequest) => Promise<AuthResponse>, isLoading }`        |
| `useRegisterMutation()`  | `{ register: (RegisterRequest) => Promise<AuthResponse>, isLoading }`  |
| `useLogoutMutation()`    | `{ logout, isLoading, isError }` (`logout` is `mutate`)                |
| `useLogoutAllMutation()` | `{ logoutAll, isLoading, isError }` (`logoutAll` is `mutate`)          |

Cache: login and register call `openSession` (token, `setQueryData(SESSION)`, preferences); logout
and logout-all call `closeSession` (token cleared, every other query removed, `SESSION` set to
`null`). `openSession`/`closeSession` use `API_QUERY_KEYS.SESSION` directly. `useSession` is renamed
`useSessionQuery`; `AuthProvider` and `useUserMenu` use it.

### account: `features/account/queries/account.queries.ts`

| Export                        | Returns                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `useAccountQuery()`           | `{ user: User \| undefined, isLoading, isError, refetch }`                         |
| `useUpdateAccountMutation()`  | `{ updateAccount: (UpdateAccountRequest) => Promise<AccountResponse>, isLoading }` |
| `useChangePasswordMutation()` | `{ changePassword: (ChangePasswordRequest) => Promise<''>, isLoading }`            |

`accountQueryOptions` goes inside `useAccountQuery` (only the hook uses it). Update sets `SESSION`
to `response.user` and `ACCOUNT` to `response`.

### members: `features/members/queries/members.queries.ts`

| Export                               | Returns                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `useMembersQuery(slug)`              | `{ members: Member[] \| undefined, isLoading, isError, refetch }`                                   |
| `useMemberActions(slug)`             | `{ changeRole(userId, role), removeMember(userId), isFailed }` (internal role and remove mutations) |
| `useLeaveWorkspaceMutation(slug)`    | `{ leaveWorkspace: mutate(), isLoading, isError }`                                                  |
| `useTransferWorkspaceMutation(slug)` | `{ transferWorkspace: mutate(TransferWorkspaceRequest), isLoading, isError }`                       |

The role and remove mutations are not exported: only `useMemberActions` uses them. Invalidation:
role and remove → `members(slug)`; leave → `WORKSPACES`; transfer → `WORKSPACES` and
`members(slug)`.

### invites: `features/invites/queries/invites.queries.ts`

| Export                          | Returns                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `useInvitesQuery(slug)`         | `{ invites: Invite[] \| undefined, isLoading, isError, refetch }`                                                                       |
| `useCreateInviteMutation(slug)` | `{ createInvite: (CreateInviteRequest) => Promise<CreateInviteResponse>, createdInvite: CreateInviteResponse \| undefined, isLoading }` |
| `useRevokeInviteMutation(slug)` | `{ revokeInvite: mutate(inviteId), isLoading, isError }`                                                                                |

Invalidation: create and revoke → `invites(slug)`. `createdInvite` is what the dialog shows after
the form resolved (today `data` of the mutation).

### workspaces: `features/workspaces/queries/workspaces.queries.ts`

| Export                             | Returns                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `workspacesQueryOptions`           | stays shared: `redirectToWorkspace` and the hook use it                                         |
| `workspaceQueryOptions(slug)`      | stays shared: `loadWorkspace` uses it (no hook reads it: `useWorkspace` reads the route loader) |
| `useWorkspacesQuery()`             | `{ workspaces: WorkspaceSummary[], isLoading }` (`[]` while loading: the switcher only lists)   |
| `useCreateWorkspaceMutation()`     | `{ createWorkspace: (CreateWorkspaceRequest) => Promise<CreateWorkspaceResponse>, isLoading }`  |
| `useUpdateWorkspaceMutation(slug)` | `{ updateWorkspace: (UpdateWorkspaceRequest) => Promise<UpdateWorkspaceResponse>, isLoading }`  |
| `useDeleteWorkspaceMutation(slug)` | `{ deleteWorkspace: (DeleteWorkspaceRequest) => Promise<''>, isLoading }`                       |

Invalidation: create → `WORKSPACES`; update and delete → remove `workspace(slug)`, invalidate
`WORKSPACES`. The feature `index` stops exporting `workspacesQueryOptions` (members used it for its
key).

`preferences` has no query of its own; `useSavePreferences` calls `updateAccount` of
`@features/account`. The `queryOptions` that no longer have a user besides their hook are inlined.

## Files

Deleted: `account-query/`, `auth-query/`, `invites-query/`, `members-query/`, `workspaces-query/`;
`hooks/use-account/`, `use-members/`, `use-invites/`, `use-workspaces/`, `use-session/` and every
`hooks/use-*-mutation/` (account 2, auth 4, invites 2, members 4, workspaces 3) and
`hooks/use-member-actions/`; `shared/session/constants/`. New in each feature:
`queries/<name>.queries.ts`, its spec, `queries/index.ts`. The `hooks/` of a feature keeps only
hooks that are not server state (see below). Components import `../../queries`; the guards in
`utils/` import it too. Nothing else moves; services are untouched.

## Open points (answered by the author, 2026-12-06)

**(4) Mutation no form awaits** (`logout`, `logoutAll`, leave, transfer, revoke; role and remove
inside `useMemberActions`): the hook returns the action as the mutation's `mutate`, plus `isLoading`
and `isError`. Navigation goes into `onSuccess` at the call site
(`logout(undefined, { onSuccess })`). Why: these screens show a failure through `isError`; a promise
would make every caller add a `catch`. Form mutations stay `mutateAsync`.

**(5) UI hooks:** `use-member-actions` merges into `members.queries.ts` as `useMemberActions` (no
router, two mutations and one failure flag). Every other UI hook stays in `hooks/` and calls the new
query hooks: `use-logout-all`, `use-user-menu`, `use-leave-workspace`, `use-create-workspace`,
`use-save-preferences`, `use-transfer-workspace`, `use-delete-workspace`, `use-update-workspace`.
`use-logout-all` renames its `isPending` to `isLoading`.

`useSavePreferences` fires and forgets: with `updateAccount` a promise it adds
`.catch(() => undefined)`, keeping today's silent failure.

## Tests

Test first, red, then code, in one commit per feature (`ai/rules/testing.md`):

- the `API_QUERY_KEYS` spec (values, nesting);
- moved specs keep their assertions, now through the new shape (`result.current.login(...)`,
  `API_QUERY_KEYS.SESSION`): `use-login/register/logout/logout-all-mutation`, `use-session`,
  `auth.query.spec` → `auth.queries.spec.tsx`; `use-update-account-mutation`;
  `use-create-workspace-mutation`;
- new, one `describe` per hook, for what has none: the query hooks (`useAccountQuery`,
  `useMembersQuery`, `useInvitesQuery`, `useWorkspacesQuery`) return the shape above, loading and
  error; every other mutation checks that it invalidates (or removes) the key of its table row and
  leaves the cache alone on failure; `createdInvite` appears after `createInvite`.

Component specs that read keys (`profile-form`, `password-section`) move to `API_QUERY_KEYS`.

## Docs

- `ai/rules/architecture.md`: role folders list `queries/`; «Web layers» flow service → queries →
  component; `shared/session` no longer holds the key.
- `ai/rules/react.md`: server state (the queries file, ready values, keys only from
  `API_QUERY_KEYS`, a component never reads a raw `useQuery` / `useMutation` result), forms line
  (`onSubmit` is the action of a mutation hook).
- `ai/rules/style.md`: the queries file is an exception to one export per file; a blank line after a
  hook call (`const queryClient = useQueryClient()`).
- `ai/map.md`: `shared/config` row, `shared/session` row, feature rows; cut within 12288 bytes (LF
  blob).
- `ai/decisions/2026-12-06-queries-layer-and-api-query-keys.md` and its index line: ready hooks over
  TanStack Query, one queries file, `API_QUERY_KEYS`; rejected: a separate top-level `data-access`
  layer, raw `useQuery` results in components.

## Verification

Web test count before: 65 files, 371 tests (after `pnpm build`; tests run against the built shared
package); after: the moved tests stay, new ones add. Order of work: keys, account, auth, members,
invites, workspaces, docs; after each step `pnpm typecheck` and `pnpm --filter @atrium/web test` are
green; at the end the `AGENTS.md` checks one by one. `route-tree.gen.ts` line-ending-only changes
are not committed. The orchestrator checks every mutation in the browser.
