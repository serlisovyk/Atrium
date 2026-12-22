# Search and filters in the audit logs (web)

**Goal:** MY-672: the behavior of `../specs/2026-12-13-my-672-audit-filters.md`.

**Decisions:** none touched (`audit-search-by-ilike` is the API side).

## The author's answers (2026-12-13, final)

- The event type filter is a set of **groups by the object of the event**; the exact set is in this
  plan; no single type is shown.
- The author: a choice from the members in the workspace log; **no author filter** in the admin
  audit (`q` finds by name and email).
- The look is MY-667's: the «Фільтри» button with a popover and the active filters as chips; reuse,
  no copy.

## Choices made in this plan

- **Groups** (`AUDIT_GROUP_TYPES`, a spec checks that every `AuditEventType` is in exactly one
  group): workspace log `projects`, `members`, `access`, `workspace`; admin audit `passwords`,
  `bans`. The admin log holds only account events and the workspace log only events with a
  workspace, so each screen offers the groups it can have. The address keeps the group ids
  (`group=projects,members`), the request maps them to types.
- **One author field, no multi-choice:** the API takes one `actorId`, so «Автор» is a `SelectField`
  with an empty option.
- **Period is one chip** (`from` and `to` are two fields in the popover, one chip with one ×).
- **Shared first, then audit.** What MY-667 built and is not about tasks moves to `shared/filters`
  (a refactor commit, the task list's tests stay green): the toolbar `ListFilters` (search +
  «Фільтри» + chips, the fields are `children`), `FiltersPanel`, `FilterChips` (a chip carries its
  own `onRemove`, so no field type leaks in), `useFiltersPanel` (gets a guard for an `Escape` that a
  nested calendar already handled), `useSearchText` (the debounced text synced with the address),
  `splitFilterValue`, `joinFilterValue`, `formatFilterValues`, the common i18n keys (`filters.*`).
  The task list keeps its fields, its options and its chips' data.
- **Address:** `auditSearchSchema` (`q`, `group`, `from`, `to`, `page`) and
  `workspaceAuditSearchSchema` (adds `actorId`); a text param goes through `String` first (the
  router parses `?q=2026` into a number). `toAuditRequest` makes the request of the API (`type` from
  the groups of the screen); `API_QUERY_KEYS.workspaceAudit(slug, request)` and
  `accountAudit(request)` take the request object.
- **Hooks:** the route's `useSearch` / `useNavigate` stay in a thin hook per route
  (`useWorkspaceAuditSearch`, `useAccountAuditSearch`: `search`, `change`, `reset`); the shared
  `useAuditFilters` builds fields, chips and handlers from them and from the groups of the screen; a
  change goes with `resetScroll: false` and `page: undefined`.
- **Components:** `AuditFilters` (the toolbar over `ListFilters`, props: `search`, `groups`,
  `members`, `onChange`, ...), `AuditLog` gets the filters, the not-found state and `isFiltered`;
  both screens stay thin.
- **Empty and keep-previous:** the queries already keep the previous page as placeholder data, so a
  filter change does not flash a skeleton.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `refactor:` `shared/filters` and the task list on it, existing tests green; the moved utils keep
   their specs.
3. `feat:` the address and the request of the audit logs: schemas, groups, `toAuditRequest`,
   service, keys, queries, test first.
4. `feat:` the filters over both audit lists: toolbar, popover, chips, the not-found state, test
   first (address to request, page reset, empty state, chips, reset, no author in the admin audit,
   `Escape` in the calendar).
5. `docs:` the web maps, README if the text is now wrong, the archive indexes.

## Verification

The checks of `AGENTS.md`, tests per package, and by hand in the browser on its own API and
database: the search «Марта», a group and a period, the address and a reload, the empty state and
its reset, both logs, mouse and keyboard, 390 px, light and dark.

## Found while building

- A child route's `search` still holds the keys its own `validateSearch` dropped (the router merges
  the raw parent search), so `/admin/audit?actorId=…` reached the screen: `toAuditRequest` takes the
  author as a separate argument that only the workspace screen passes, and a test holds it.
- `toAuditNavigation` is called with the search type spelled out: inferred from the changes it would
  make every key required.
- `MultiSelectOption` and `SelectFieldOption` are exported from `@atrium/ui`.
