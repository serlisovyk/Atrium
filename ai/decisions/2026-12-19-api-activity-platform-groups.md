# Every module of the API belongs to a group, and a group is imported through its index

Date: 2026-12-19 · Status: accepted

## Context

`AppModule` imported 20 modules where `api-domain-groups` said at most nine. `notifications`,
`saved`, `system`, `maintenance`, `realtime` and `audit` lay at the root of `modules/` beside the
groups, three group modules were imported by their file and the rest through an index, and the
barrels exported names nobody imported.

## Decision

- Six groups, no module at the root of `modules/`: `identity`, `workspaces`, `tracker`, `admin`,
  `activity` (`notifications`, `saved`: what happens to a person) and `platform` (`system`, `audit`,
  `realtime`, `maintenance`: what the product runs on). `audit` is in `platform` because identity,
  workspaces, tracker and admin all import it.
- `AppModule` lists the `common` modules and the six groups, nothing else; the list of groups is the
  limit, not a number.
- A group module is `<Group>Module` in `<group>.module.ts` with an `index.ts` that exports only that
  module (`ActivityModule`, `AdminModule`, `IdentityModule`, `PlatformModule`, `TrackerModule`). The
  one exception is `WorkspacesGroupModule` in `workspaces-group.module.ts`: `WorkspacesModule` is
  the feature `workspaces/workspaces`.
- Only `AppModule` imports a group index; a feature still imports a feature folder, never a group,
  so no cycle appears. `platform.module.ts` replaces `app.module.ts` as the one file allowed to
  import `RealtimeModule`.
- Every export of an `index.ts` is imported from outside its folder, in `src` or in the tests; an
  export that is not is removed. `ServerAdmin` leaves the index of `admin`: its parts reach it by a
  relative path.

## Consequences

- A new domain is a new group; a feature of a domain is a folder in its group.
- The tests mirror the groups: `activity/` and `platform/` in each kind.
- Rejected: `audit` as a seventh module outside the groups (a root module again); a `knip` run in
  `pnpm lint` (a new dependency for one rule): the check is a line of the self-review.
