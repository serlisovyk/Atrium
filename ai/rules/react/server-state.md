# React: server state

## Server state

- TanStack Query owns everything that comes from the API. Server data is never copied into
  `useState`, a context or a Zustand store.
- A component never calls `fetch` or axios. The request lives in the feature's service
  (`<name>.service.ts`), a class that extends `BaseService` of `shared/api`: its `get`, `post`,
  `patch` and `delete` take the schema from `@atrium/shared`, throw on a non-2xx status and return
  the parsed answer. A payload that fails its schema is an error, not data. The `Bearer` header and
  the refresh on `401` belong to the axios instance (decision `axios-instance-and-shared-refresh`),
  never to a service.
- A file goes to the storage through `useUploadFileMutation` of `shared/upload` (progress, cancel,
  the text of the error), with the purpose and, in a workspace, the slug; the feature then puts the
  confirmed file where it belongs. It is the one place that sends outside the API, by XHR (`fetch`
  reports no upload progress) and without the token. A picture a person can change or remove
  (avatar, workspace and project icons) is the `PictureSettings` block of the same folder.
- The feature's `queries/<name>.queries.ts` holds every hook over the service: `use<Name>Query` and
  `use<Name>Mutation`. A hook returns ready values (`{ user, isPending, isError, refetch }`,
  `{ login, isPending }`), never the result of `useQuery` / `useMutation`; a component never calls
  those or reads `data` or `mutateAsync`. The flag keeps TanStack's own name, `isPending`; a field
  is renamed where it is destructured (`const { mutate: revokeInvite, isPending } = ...`), and
  `return` holds shorthand fields only (picking a field out of a response, `invites: data?.invites`,
  is not a rename). A mutation a form awaits returns its action as a function that gives a promise
  (`mutateAsync`); any other returns `mutate` and `isError`, and the call passes `onSuccess` for
  what follows. A `queryOptions` object exists only where the router or a prefetch also loads the
  query (`readSession`, `loadWorkspace`, `boardQueryOptions`, `taskFeedQueryOptions`); the hook and
  the loader share it. A hook that navigates or joins another feature stays in `hooks/`.
- Every query key comes from `API_QUERY_KEYS` of `@shared/config`, never a literal: the key of a
  mutation's invalidation or `setQueryData` is the key of its query.
- A mutation names the queries it invalidates or removes in its `meta` (`invalidates`, `removes`:
  keys from `API_QUERY_KEYS`); the client of `createQueryClient` does it, and a mutation that is
  awaited resolves after the refetch. No `useQueryClient` and `onSuccess` for that: `onSuccess` is
  for patching the cache (`setQueryData`). An optimistic update cancels the running queries, saves
  the previous cache in the `onMutate` context, patches it with `setQueryData` and restores it in
  `onError`; the `meta` refetch settles it.
- A query is retried only without an answer or on `5xx`, at most twice, never on `4xx`: a hook sets
  no `retry` of its own. A test client built by `createTestQueryClient` retries nothing.
- A component reads what a route loads through its query (`useWorkspace`), never `useLoaderData`:
  the loader only warms the cache, and only an observed query is refetched when the window regains
  focus.
- A route gets a `loader` only for the first screen of a page the user enters from a link (a
  project's board or list, «Мої задачі», a workspace, a project, a task); settings, log, analytics
  and trash get none. The loader reads through
  `queryClient.query({ ...options, staleTime: 'static' })` of the shared query options (never a
  second key), and awaits it only when `preload` is set: a real visit starts the request and the
  screen shows its skeleton, a hover (`defaultPreload: 'intent'`) leaves the data in the cache
  before the click. A warm-up never throws: the screen owns its error state. The router keeps no
  data of its own (`defaultPreloadStaleTime: 0`).
- A link that opens a dialog warms the dialog's data with `prefetch*` after a pause of 150 ms of a
  mouse or a pen, never on a touch or during a drag. A query a prefetch and a loader fill sets
  `PREFETCH_STALE_TIME`, so the screen mounting does not fetch it a second time.
- A real-time event only invalidates the queries it touches (`invalidateQueries`, by keys from
  `API_QUERY_KEYS`); the refetch is the one source, there is no second copy of the data and no
  hand-made patch. A feature subscribes in a hook through `useSocketEvents` (a schema per event; an
  own echo, `originId` equal to `TAB_ID`, is skipped) and `useWorkspaceRoom` / `useProjectRoom`;
  never `socket.on` in a component. A refetch that may answer `404` must not be provoked on what the
  event removed (a deleted project): invalidate its list only.
- A component that reads a query renders every state: pending, error, empty and filled. A failed
  request shows an error state, never a blank screen; a failed load of a list or a section is the
  `LoadError` of `@atrium/ui` with a retry, never a hand-made block.
- A list that loads shows `SkeletonList` with a placeholder row of its own shape
  (`SKELETON_LIST_ROWS`, or `SKELETON_OVERVIEW_ROWS` in an overview block), never a `Spinner`; a
  `Spinner` stays where the content has no shape.
