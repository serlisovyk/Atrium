# Query Client Plan

**Goal:** one `createQueryClient` of `shared/api` gives the app a `MutationCache` that invalidates
and removes the queries a mutation names in its `meta`, and a retry policy that skips `4xx`. The
nine mutations that repeat `useQueryClient` + `onSuccess` declare `meta` instead; the five places
that built a `QueryClient` use it.

**Spec:** `ai/superpowers/specs/2026-12-06-query-client.md`. Branch `my-456-query-client`, issue
MY-456. Decision record, written with the docs: `2026-12-06-query-client-defaults.md`.

## Author decisions (2026-12-06, final)

- `createQueryClient` lives in `shared/api/query-client/create-query-client.ts` (a folder with an
  `index.ts`, exported from `shared/api`); the `Register` augmentation is
  `shared/api/react-query.d.ts`, next to `axios.d.ts`.
- The explicit `retry: false` goes from `sessionQueryOptions` too (`fetchSession` catches its own
  error) and from `useResetLinkQuery`.

## Code

`shared/api/query-client/`:

- `create-query-client.ts`: `createQueryClient(config?)` returns a `QueryClient` over `config`, with
  `queries.retry` defaulting to `shouldRetryQuery` (a `config` value wins, so the test client turns
  retries off) and a `MutationCache` whose `onSuccess` reads `mutation.meta`: `removeQueries` for
  each key of `removes` first, then `Promise.all` of `invalidateQueries` for each key of
  `invalidates`, returned so `mutateAsync` resolves after the refetch. The `config` type omits
  `mutationCache`, the one thing the function owns.
- `utils/should-retry-query/`: `shouldRetryQuery(failureCount, error)`: false from
  `MAX_QUERY_RETRIES` failures on, false for an axios error that has a response with a status below
  `500`, false for an error that is not an axios error, true otherwise (no response, `5xx`).
- `constants/query-client.constants.ts`: `MAX_QUERY_RETRIES = 2` and
  `FIRST_SERVER_ERROR_STATUS = 500`.
- `types/`: the config type. `index.ts` exports `createQueryClient` only.
- `shared/api/react-query.d.ts`: `Register { mutationMeta }` with `removes?` and `invalidates?` as
  `QueryKey[]`; `shared/api/index.ts` exports `createQueryClient`.
- `QueryProvider` calls `createQueryClient()`.

`shared/testing/create-test-query-client.ts`: `createTestQueryClient()` is `createQueryClient` with
`defaultOptions.queries.retry: false`. `render-hook-with-query`, `render-with-providers`,
`render-with-router` and `app/testing/render-route` use it. Component specs with a bare
`new QueryClient()` keep theirs: the mutations they go through (account, auth) patch the cache with
`setQueryData` and need no invalidation, as do `auth.queries.spec` and `load-workspace.spec`, which
only read.

Mutations (keys only from `API_QUERY_KEYS`; the MY-458 style stays: `isPending`, renames at the
destructuring, shorthand `return`; `useQueryClient` and its import leave the three files):

- `meta: { invalidates: [...] }`, no `onSuccess`: `useCreateInviteMutation`,
  `useRevokeInviteMutation` (invites), `useChangeMemberRoleMutation`, `useRemoveMemberMutation`
  (members), `useLeaveWorkspaceMutation` (workspaces), `useTransferWorkspaceMutation` (workspaces
  and members), `useCreateWorkspaceMutation` (workspaces), `useAcceptInviteMutation` (invites; only
  the invalidation of the workspaces moves).
- `meta: { removes: [workspace(slug)], invalidates: [WORKSPACES] }`: `useUpdateWorkspaceMutation`,
  `useDeleteWorkspaceMutation`.
- Untouched: `closeSession`, and the mutations with `setQueryData`, `openSession` / `closeSession`
  or `onError` (account, auth, password-reset). `useAcceptInviteMutation` keeps its `onError`, which
  invalidates the invite link only for `NOT_FOUND` and so depends on the error code, and with it
  `useQueryClient`: the one that stays in `invites.queries.ts`.

`retry: false` leaves `sessionQueryOptions`, `useResetLinkQuery` and `invitePreviewQueryOptions`.

## Tests, first and seen failing

1. `create-query-client.spec.ts`: a mutation with `meta.invalidates` invalidates its keys, leaves
   the others, and `mutateAsync` resolves only after the refetch of an active query finished;
   `meta.removes` removes the query of the key and of its descendants before the invalidation (the
   removed one is not refetched); a mutation without `meta` does nothing; a query answered `404` is
   requested once; `500` three times; a failed `fetch` three times; `config` overrides the default
   retry.
2. `should-retry-query.spec.ts`: the table of the spec, including the third failure and a non-axios
   error.
3. The existing hook specs stay as they are and pass over `createTestQueryClient`. `QueryProvider`
   keeps its own spec.

Commits: plan + spec; `feat:` `createQueryClient` with its specs and `QueryProvider`; `refactor:`
the test helpers on `createTestQueryClient`; `refactor:` the mutations on `meta` and the
`retry: false` removals; `docs:` rule, decision, map.

## Docs

- `ai/rules/react.md`: a mutation declares what it invalidates or removes in `meta`; the retry
  policy in one clause.
- `ai/decisions/2026-12-06-query-client-defaults.md` and its line in the index.
- `ai/map.md`: `query-client` in the `shared/api` row, trimmed by the same length elsewhere in the
  file.

## Verification

The `AGENTS.md` checks in order. In the browser (own API on port 3183, own Postgres, web on 5183):
`/w/<unknown-slug>` answers not-found at once; invites, roles, members, create, rename and delete
workspace refresh their lists; the network panel has no request to the old slug; desktop and 390 px,
keyboard and mouse, light and dark.
