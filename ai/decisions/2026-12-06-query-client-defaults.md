# One query client sets what a mutation refreshes and when a query retries

Date: 2026-12-06 · Status: accepted

## Context

Every mutation that changed a list repeated `useQueryClient()` and an `onSuccess` that returned
`invalidateQueries`; forgetting the `return` silently dropped the wait. The app had no client
settings: TanStack Query retries a failed query three times with pauses of 1, 2 and 4 s, so a `404`
or a `403` showed a spinner for about seven seconds, and `retry: false` was written by hand in single
queries.

## Decision

- `createQueryClient` of `shared/api` is the only place that builds the app's `QueryClient` (the tests
  use `createTestQueryClient`, the same client with `retry: false`).
- Its `MutationCache` reads `mutation.meta`: it removes the queries under `meta.removes`, then
  invalidates `meta.invalidates` and returns the promise, so `mutateAsync` resolves after the refetch.
  The two keys are typed through `Register` (`mutationMeta`).
- A query is retried only when the server did not answer or answered `5xx`, at most twice; a `4xx` is
  never retried. `401` stays with the axios interceptor, mutation retries stay as they were.

## Consequences

- A mutation says what it changes in one line of `meta`, keys from `API_QUERY_KEYS`; `onSuccess` stays
  for what only code can do (`setQueryData`, opening a session).
- A spec whose mutation must refresh a list uses a client from `createQueryClient`; a bare
  `new QueryClient()` loses the invalidation without a sound.
- Rejected: a `createUseMutation` factory over a global registry of the API (the hook would lose its
  named return values, `createInvite`, `isPending`, and the registry would become a second source of
  keys).
- Rejected: keeping `useQueryClient` and `onSuccess` in every mutation (the repetition and the lost
  `return` that this record removes).
- Rejected: TanStack's default of three retries (it delays every error of a `4xx` and hides a `404`
  behind a spinner).
