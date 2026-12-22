# Query Client In The Provider Plan

**Goal:** the `QueryClient` lives inside `QueryProvider`; the router gets the same client from it at
render time, and `main.tsx` no longer knows about the client.

**Spec:** none: behavior does not change, the router, guard and logout tests pin it. Branch
`my-444-query-client-in-provider`, issue MY-444.

## Design

- **`QueryProvider`** creates the client once per component life:
  `useState(() => new QueryClient())`. A bare `new QueryClient()` in the body would build an empty
  cache on every render. `Providers` and `QueryProvider` take only `children` (`PropsWithChildren`);
  `QueryProviderProps` and `app/query-client.ts` go.
- **Router:** `createAppRouter(queryClient, history?)` takes the client; there is no module router.
  `App` reads the client with `useQueryClient()` and creates its router once with
  `useState(() => createAppRouter(queryClient))`, so the `beforeLoad` guards await the same client
  the components use, with no placeholder client. `register.d.ts` registers
  `ReturnType<typeof createAppRouter>`. Decision `route-guards-in-the-router` stays valid: the guard
  is still a `beforeLoad` that awaits the session query through the router context.
- **`renderRoute`** keeps its API (`renderRoute(path, { isSignedIn })` returns `router` and
  `queryClient`). It creates its own client, seeds the session into it, creates the test router with
  it, and renders inside its own `QueryClientProvider` and `AuthProvider` (`Providers` would create
  a client the test cannot reach).

## Tests first

- `QueryProvider` (`query-provider.spec.tsx`): a probe reads `useQueryClient()`; after a re-render
  the client is the same one. A regression test: React Compiler memoizes the naive
  `new QueryClient()` in the body too, so it does not fail against it; `useState` keeps the
  guarantee without the compiler.
- Router, guard and logout tests stay as they are and stay green.

## Steps

1. Plan (this commit).
2. `QueryProvider` and `Providers` without props, with the test; `App`, `router.ts`, `main.tsx`,
   `renderRoute`; `query-client.ts` and `QueryProviderProps` removed.
3. Docs: `ai/map.md` (`app/` without `query-client.ts`), the decision record is not touched.

## Verification

The `AGENTS.md` checks; the dev server serves `/login`.
