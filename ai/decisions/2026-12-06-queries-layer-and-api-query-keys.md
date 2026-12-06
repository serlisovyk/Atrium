# Ready hooks over TanStack Query in `queries/`, keys in `API_QUERY_KEYS`

Date: 2026-12-06 · Status: superseded by 2026-12-06-hooks-return-ispending.md

## Context

Each feature spread TanStack Query over a `<feature>-query/` folder of `queryOptions` and a folder per hook
in `hooks/`, and a hook returned the raw result of `useQuery` / `useMutation`: components picked `data`,
`isPending` and `mutateAsync` themselves. Query keys were written by hand in every file, so a typo broke an
invalidation without a sound.

## Decision

- The hooks of a feature live in one file, `features/<name>/queries/<name>.queries.ts`, and return ready
  values: `{ user, isLoading, isError, refetch }`, `{ login, isLoading }`. A component never calls
  `useQuery` / `useMutation` and never reads `data`, `mutateAsync` or `isPending`.
- A mutation a form awaits returns its action as a promise (`mutateAsync`), so `Form` shows the server
  errors. Any other returns `mutate` and `isError`; navigation goes into the `onSuccess` of the call.
- Query keys are plain arrays of the `API_QUERY_KEYS` class in `shared/config`; a workspace's keys
  (`members`, `invites`) are built from `workspace(slug)`. A `queryOptions` object is kept only where the
  router also loads the query (session, workspace, workspaces); the hook and the loader share it.
- A hook that navigates or joins another feature stays in `hooks/` and calls the query hooks; the queries
  file knows no router.

## Consequences

- A component reads values, not TanStack Query's result shape, and a key is checked by the compiler.
- The queries file is an exception to one export per file (`ai/rules/style.md`).
- Rejected: a separate top-level `data-access` layer (one more layer between the service and the
  component, with no job the queries file does not already do).
- Rejected: hooks that return the raw `useQuery` / `useMutation` result (every component repeats the
  picking and the renaming).
