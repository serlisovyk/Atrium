# Ready hooks in `queries/` return `isPending`, keys in `API_QUERY_KEYS`

Date: 2026-12-06 · Status: accepted

## Context

Each feature spread TanStack Query over a `<feature>-query/` folder of `queryOptions` and a folder
per hook, and a hook returned the raw `useQuery` / `useMutation` result. Query keys were written by
hand, so a typo broke an invalidation without a sound. The first queries layer then returned
`isLoading: isPending`: TanStack's `isLoading` means `isPending && isFetching`, ours meant
`isPending`, so one thing had two names, and action names were set in `return`, which hid the shape
of a hook.

## Decision

- The hooks of a feature live in one file, `features/<name>/queries/<name>.queries.ts`, and return
  ready values: `{ user, isPending, isError, refetch }`, `{ login, isPending }`. A component never
  calls `useQuery` / `useMutation` and never reads `data` or `mutateAsync`.
- The flag keeps TanStack's name, `isPending`. A field is renamed where it is destructured
  (`const { mutate: revokeInvite, isPending } = ...`); `return` holds shorthand fields only. Picking
  a field out of a response (`invites: data?.invites`) is a value, not a rename, and stays in
  `return`.
- A mutation a form awaits returns its action as a promise (`mutateAsync`). Any other returns
  `mutate` and `isError`; navigation goes into the `onSuccess` of the call.
- Query keys are plain arrays of the `API_QUERY_KEYS` class in `shared/config`; a workspace's keys
  are built from `workspace(slug)`. A `queryOptions` object is kept only where the router also loads
  the query; the hook and the loader share it.
- A hook that navigates or joins another feature stays in `hooks/`; the queries file knows no
  router.

## Consequences

- A component reads values and `isPending` as the library documents it; a key is checked by the
  compiler.
- The queries file is an exception to one export per file (`ai/rules/style/`).
- Rejected: a separate top-level `data-access` layer (no job the queries file does not already do).
- Rejected: hooks that return the raw `useQuery` / `useMutation` result (every component repeats the
  picking and the renaming).
- Rejected: `isLoading` as our own word for `isPending` (it clashes with TanStack's own flag).
