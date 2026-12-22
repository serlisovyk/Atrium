# Hooks return `isPending`

**Goal:** MY-458: the hooks of the queries layer and of `hooks/` return `isPending`, TanStack
Query's own name, and rename fields where they are destructured, never in `return`. Observable
behavior does not change, so there is no spec.

**Decisions:** a new record, `2026-12-06-hooks-return-ispending`, partly supersedes the return shape
of `queries-layer-and-api-query-keys` (the old record is not edited; its line stays in the index).

## Choices made in this plan

- **One name for one thing.** The flag meant TanStack's `isPending` ("no data yet" for a query,
  "running" for a mutation) under the name `isLoading`, which TanStack uses for
  `isPending && isFetching`. The hook now says what the library says.
- **Rename at the destructuring.**
  `const { mutate: revokeInvite, isPending, isError } = useMutation(...)` and
  `return { revokeInvite, isPending, isError }`: the return lists what the hook gives. Picking a
  field out of the response (`invites: data?.invites`, `workspaces: data?.workspaces ?? []`, `user`)
  stays in `return`: it is a value, not a rename.
- **Hooks of `hooks/`.** `useLogoutAll`, `useUserMenu` and `useTransferWorkspace` read `isPending`
  too. `useLogoutAll` frees the name `logoutAll` for its wrapper by renaming the mutation at the
  destructuring (`logoutAll: mutate`) and returns shorthand; `useTransferWorkspace` and
  `useLeaveWorkspace` move `isFailed: isError` into the destructuring. `useResetLinkQuery` computes
  its error flag under its own name instead of renaming in `return`.
- **Components.** `ProfileSection`, `LogoutAllConfirm`, `InviteList`, `MemberList`,
  `TransferWorkspaceForm` (`isPending: isTransferring`) and `ResetPasswordScreen` read `isPending`.
  `packages/ui` props are not touched.

## Order

1. Plan (this commit).
2. Tests first: the specs of the hooks and the auth provider expect `isPending`; run them, see them
   fail.
3. Code: queries layer, `hooks/`, components, in one `refactor:` commit with the specs.
4. Docs: `ai/rules/react.md`, the new decision record and its line in the index.

## Verification

`isLoading` is gone from `apps/web/src`; no hook of `queries/` or `hooks/` renames in `return`. The
checks of `AGENTS.md`, then the web app in the browser: the loading and the error states of the
profile, the members, the invites and the reset link, and the disabled buttons while logging out and
transferring.
