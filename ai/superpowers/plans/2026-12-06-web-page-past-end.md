# Page past the end

**Goal:** MY-466: a `?page=` past the last page lands on the last page on the workspace log, the
account log and the user list, and the README states what exists. Behavior: the spec of the same
name.

**Decisions:** none new; `queries-layer-and-api-query-keys` shapes where the query values come from.

## Choices made in this plan

- **One hook in `shared/hooks`, `useLastPageRedirect`.** It is the one piece of logic the three
  screens share and it knows no feature: it takes `page`, `pageCount`, `isSettled` and a
  `replacePage` callback, and calls the callback with the last page (or 1 for an empty list) when
  `page` is past it. `shared/hooks` is the layer for such a hook (`ai/rules/architecture.md`: what
  several features use goes to `shared/`), and a copy per screen or a copy per feature is what the
  issue forbids. Alternatives: a check inside `Pager` (a presentational component that is also
  hidden for one page, so it never renders for the empty-looking page) and a router `loader` (the
  page count is server data that lives in TanStack Query, not in the router).
- **`isSettled` comes from the query hooks.** `useWorkspaceAuditQuery`, `useAccountAuditQuery` and
  `useAdminUsersQuery` return `isSettled: isSuccess && !isPlaceholderData`. `keepPreviousData` shows
  the previous page while the next loads, and its page count must not move the address; an error
  leaves `isSuccess` false, so a failed load never navigates.
- **`replacePage` comes from the page hooks** (`useWorkspaceAuditPage`, `useAccountAuditPage`,
  `useAdminUsersSearch`): the navigation they already do in `changePage`, with `replace: true`. Page
  1 drops `?page`, as in `changePage`; the users hook keeps `searchTerm`.
- **Each screen calls the hook** next to its query, so the three screens behave the same without a
  wrapper component.

## Layout

- `apps/web/src/shared/hooks/use-last-page-redirect/`, its types in `shared/hooks/types/`.
- `apps/web/src/features/audit` and `features/admin`: `queries` (`isSettled`), the page hooks
  (`replacePage`), the three screens.
- `README.md`: "Features" and the sections that no longer match `main`.

## Tasks

Commits on `my-466-page-past-end`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Redirect.** The hook, the query values, the page hooks and the three screens (`fix:`). Test
   first: on each of the three screens `?page=99` lands on the last page and the address is that
   page; the list on `?page=2` of an empty list lands on page 1; an empty first page shows the empty
   state; a failed load keeps the address; the hook itself (past the end, on the last page, not
   settled).
3. **README.** The feature list and the sections checked against `main` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller opens the three addresses with `?page=99` in a browser.
