# Audit log pages

**Goal:** MY-437: the workspace "Журнал" for owner and admin and the account log for the server
admin, read from the endpoints of MY-436 and MY-435. Behavior: the spec of the same name. The API
and the event types are `2026-12-06-workspace-audit-log.md` and `2026-12-06-api-audit-log.md`.

**Decisions:** none new; `audit-event-details` says what `details` holds;
`queries-layer-and-api-query-keys`, `session-area-and-components-folder` and
`route-guards-in-the-router` shape the feature.

## Choices made in this plan

The issue leaves the places open; the existing patterns answer each of them.

- **The workspace log is `/w/$slug/log`, in the slot the sidebar already holds.** The sidebar shows
  a "Журнал" coming-soon item to owner and admin (`MANAGER_ITEMS`); it becomes a `SidebarLink` to
  the route and `MANAGER_ITEMS` goes away. A member and a guest never see the item, as before. The
  route guards like `settings`: `requireWorkspaceManager` in the loader throws the not-found screen,
  so a member who types the address gets what the API answers (`404`) and no request is made.
- **The account log is its own page, `/admin/audit`, guarded by `requireServerAdmin`.** The admin
  reaches it from the user menu ("Журнал акаунтів", next to "Користувачі", admin only) and from a
  link in the head of both admin pages. Alternatives: tabs on one `/admin` page (a layout and a tab
  component for two screens) and the log under the user list on `/admin/users` (two pagers and two
  searches in the address on one page). A page per log keeps each address, page number and test on
  its own.
- **One feature, `features/audit`, for both logs.** The item, the list, the text of an event and the
  states are the same; only the query (`workspaces/:slug/audit`, `admin/audit`) and the page param
  differ. Two thin screens (`WorkspaceAuditScreen`, `AccountAuditScreen`) feed one `AuditLog`
  component.
- **The page is in the address, `?page=`**, as on `/admin/users` (a zod search schema that falls
  back to page 1). The page size is the API default of 20. A page past the end is an empty list with
  the real total; the empty state shows for an empty list, and the pager keeps a way back.
- **The pager moves to `shared/components/pager`.** `AdminUsersPager` is exactly what both logs need
  (previous, "page of", next, hidden for one page). A second copy under `audit` would be real
  duplication, so the first code commit moves it, with its texts to `common.pager.*`, and the users
  screen uses it.
- **The text of an event is built from the type and its data, never stored.** The locales hold one
  sentence per type (`audit.events.<type>`) with the variables `target`, `name`, `slug`, `from`,
  `to`, `role`, `fromRole`, `toRole`, `reason`. The actor is the heading of the row, so the
  sentences have no subject and no gendered verb ("Змінено назву: «A» → «B»"). A hook
  (`useAuditEventText`) fills the variables: an account that no longer exists (`null`) reads
  "Видалений акаунт"; a detail that is missing reads "—"; a role value is translated by
  `roles.<role>` when it is a known role and shown as it came otherwise; keys of `details` the page
  does not know are ignored. An event whose `type` the page does not know cannot reach it: the
  shared schema rejects the response, which shows the load error.
- **Time is date and time**, a new `formatDateTime` next to `formatDate` in `shared/utils`.
- **Query keys:** `API_QUERY_KEYS.workspaceAudit(slug, page)` under `workspace(slug)` and
  `accountAudit(page)`; both use `keepPreviousData` for the pager, like the users list. No mutation
  of this task refreshes them; a revisit refetches on mount as the other lists do.

## Layout

- `packages/shared`: the root exports `AUDIT_EVENTS_PAGE_MAX` for the search schema; the schemas and
  types (`auditEventsResponseSchema`, `AuditEvent`) exist.
- `apps/web/src/shared`: `components/pager`, `utils/format-date-time`, `config`
  (`API_ROUTES.workspaceAudit(slug)` and `ADMIN_AUDIT`, `ROUTES.LOG` and `ADMIN_AUDIT`, the two
  query keys), locales `common.pager.*`.
- `apps/web/src/features/audit/`: `audit-service/`, `queries/` (`useWorkspaceAuditQuery`,
  `useAccountAuditQuery`), `schemas/` (`auditSearchSchema`), `hooks/` (`use-audit-event-text`,
  `use-workspace-audit-page`, `use-account-audit-page`), `components/` (`audit-log`, `audit-list`,
  `audit-item`, the two screens), `testing/` (fixtures and a stub of both endpoints).
- `apps/web/src/pages/`: `workspace-log-page`, `admin-audit-page`.
- `apps/web/src/app`: routes `_shell/w/$slug/log.tsx` and `_plain/admin/audit.tsx`, the sidebar
  link, `route-tree.gen.ts`; `features/auth`: the user-menu entry.
- Locales `uk` and `en`: `audit.*`, `admin.audit.*`; `shell.nav.log` stays.
- Docs: `ai/map/web.md`, this plan and spec with their indexes.

## Tasks

Commits on `my-437-web-audit-logs`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Shared pager.** `shared/components/pager` replaces `AdminUsersPager` (`refactor:`). Test first:
   the pager (hidden for one page, status text, previous and next disabled at the ends, callbacks).
3. **Audit log pages.** Config paths and keys, `formatDateTime`, the `audit` feature (service,
   queries, search schema, text hook, components), both routes with their guards, both pages, the
   sidebar link, the user-menu entry, the cross-links, locales (`feat:`; the account log shares
   every piece of the feature, so it is one commit). Test first: the service and queries; the text
   of every event type in both languages, a gone account, a missing and an unknown detail; the
   workspace page for owner and admin (events newest first with actor, text and time; paging through
   `?page=`; empty state; failed load with retry); a member and a guest get the not-found screen and
   no request; the sidebar link for owner and admin only; the account page for the server admin
   (with the ban reason), another account and a signed-out visitor, its empty state, the menu entry
   and the links.
4. **Docs.** `ai/map/web.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the pages in a browser against a real server: desktop
and 390 px, keyboard, both color schemes, an owner reading the events of their own actions, a member
without the item, the admin reading the account log, the paging.
