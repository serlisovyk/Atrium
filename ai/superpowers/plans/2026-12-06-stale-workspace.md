# Stale workspace

**Goal:** MY-471: the open workspace (role, membership) follows the server when the window regains
focus, and a member who lost the workspace leaves it. Behavior: the spec of the same name.

**Decisions:** `queries-layer-and-api-query-keys` (the workspace `queryOptions` is shared by the
loader and the hook), `query-client-defaults` (a `4xx` is never retried, so a `404` arrives at
once).

## Cause

`useWorkspace()` reads `useLoaderData`: nothing observes the workspace query, so a focus refetch
never touches it, and the router re-runs the loader only on entering the route or changing `$slug`.
The role looks fresh only because `useMembersQuery` refetches on focus. After a removal that query
gets `404` and nobody handles the error.

## Open questions (to decide before the code)

1. **Where the `404` is caught.**
   - **A (recommended): the workspace layer.** A hook in `features/workspaces/hooks/` runs in the
     `$slug` route component and subscribes to the `QueryCache` for the queries under
     `API_QUERY_KEYS.workspace(slug)` (the workspace itself, `members`, `invites`, `audit`; all sit
     behind `WorkspaceMemberGuard`). On an action with a `NOT_FOUND` error it removes those queries,
     invalidates `WORKSPACES`, shows the toast and navigates to `/` (`replace`). The router and the
     toast stay out of `shared/api`.
   - B: `QueryCache.onError` in `createQueryClient`. One place for every query, but it must pull the
     slug out of an arbitrary key, and the `QueryClient` is built above the router, so it would need
     a navigate callback injected by the provider; a `404` of an unrelated query (an invite link, an
     admin user) must be filtered out by hand.
   - C: each query hook handles its own `isError`. Rejected: repeats in every hook, and a screen
     that shows no such query (settings) would never notice.
2. **How the toast is shown.** `@atrium/ui` has a `Toast` component but the web app has no host and
   no imperative API.
   - **A (recommended): a small Zustand store `shared/toast` (`useToastStore`: one message, `show`,
     `close`) and a `ToastHost` in `BaseLayout` that renders `Toast`.** The message is shown after
     the navigation to `/`, survives it, and the next features can reuse it (UI state, small).
   - B: `/?notice=left-workspace`, read by the home page. No store, but the notice sits in the
     address and reappears on reload.
3. **Where a lowered role goes from the settings.** The issue says «на обзор», but
   `requireWorkspaceManager` on a direct visit throws `notFound()` (the not-found page), not the
   overview.
   - **A (recommended): redirect to the overview (`/workspaces/<slug>`) as the issue states**; the
     direct visit keeps the not-found page.
   - B: also show the not-found page (the same as the direct visit), consistent but contradicts the
     «Готово когда».
4. **How a component reads the workspace.** **Recommended: `useSuspenseQuery` with
   `workspaceQueryOptions(slug)`** in `useWorkspaceQuery` of the queries file, `useWorkspace()`
   keeps its return value (the route's `slug` param through `getRouteApi`). The loader already
   warmed the cache, so the data is never `undefined`, and a failed background refetch does not
   throw while data exists. Alternative: `useQuery` with `initialData` from the loader (an
   `undefined` branch in every caller).
5. **Toast text.** `workspaces.lost` in both locales: «Вас більше немає в цьому просторі» / «You are
   no longer in this workspace».

## Author's decisions

All recommended answers were accepted: (1) A, the workspace layer; (2) A, the `shared/toast` store
and a `ToastHost` in `BaseLayout`, kept minimal, with a decision record; (3) A, a redirect to the
overview; (4) `useSuspenseQuery` in `useWorkspaceQuery`; (5) the key `workspaces.lost`.

## Changes while building

- The sidebar read the role from the loader data too, so `useOpenWorkspace` of the layout reads it
  through `useOpenedWorkspaceQuery`. That observer has `staleTime: Infinity`: a changed slug would
  otherwise refetch a workspace the loader has just fetched. The focus refetch comes from the
  `useSuspenseQuery` of the open screen, and the workspace query has `refetchOnMount: false` (the
  loader is the fresh read on entering).
- The lowered role leaves both manager-only screens, the settings and the log, so a
  `WorkspaceManagerGuard` wraps their pages and redirects to the overview; `requireWorkspaceManager`
  stays for a direct visit.
- The stub of the workspace API answers the nested resources (`members`, `invites`) of a known
  workspace and `404` only for an unknown one, since the layer now leaves on a `404` of any of them.
- The own rename and delete do not put `removes` of the old workspace in the mutation `meta`: it ran
  before the navigation, the still-mounted screen refetched the old slug, got `404` and the layer
  raised a false toast. `useUpdateWorkspace` and `useDeleteWorkspace` remove the old workspace
  queries after the `navigate`. The layer leaves at most once per slug (a flag in the effect), so
  several `404` events give one toast and one navigation.

## Layout (with the recommended answers)

- `features/workspaces/queries/workspaces.queries.ts`: `useWorkspaceQuery(slug)`; the loader stays
  `loadWorkspace` (warms the cache).
- `features/workspaces/hooks/use-workspace/`: reads through `useWorkspaceQuery`;
  `hooks/use-leave-lost-workspace/`: the cache subscription, the toast, the navigation.
- `features/workspaces/components/workspace-manager-guard/`: redirects to the overview when the role
  is not a manager.
- `shared/toast/` (store) and `app/layout/components/toast-host/`; locale keys in `uk` and `en`.
- `app/routes/_shell/workspaces/$slug.tsx`: the component calls the leave hook and renders `Outlet`.
- `ai/map/web.md`; a decision record for the shared toast (`shared/toast`), added to the decisions
  index.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Observed workspace.** Test first: with the workspace on screen, the server now answers another
   role, the window loses and regains focus (`focusManager`), and the owner sections of the settings
   and the manager buttons follow (`feat:`).
3. **Lost workspace.** Test first: a `404` of the members query after a focus goes to `/` with the
   toast and the workspace gone from the switcher; the toast host (`feat:`).
4. **Lowered role on the settings.** Test first: the role becomes member while the settings are
   open, the screen goes to the overview (`feat:`).
5. **Docs.** The map and the README if the structure line changes (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the three «Готово когда» cases in a browser with two
sessions.
