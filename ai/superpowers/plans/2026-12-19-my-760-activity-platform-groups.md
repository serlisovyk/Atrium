# The groups `activity` and `platform`, groups imported through an index

**Goal:** MY-760. A move, no spec: every route and response stays. `AppModule` lists the `common`
modules and the groups, each through its `index.ts`, and no export of a barrel is left without an
outside import.

## Author's answers (2026-12-19, final)

- `audit` goes into `platform/` (identity, workspaces, tracker and admin import it).
- `WorkspacesGroupModule` keeps its name and file: `WorkspacesModule` is the feature
  `workspaces/workspaces`. It is the one exception in the rule; every other group is
  `<Group>Module`.
- The barrel check is a one-off clean-up (a script run by hand, not committed) plus a line in
  `ai/skills/self-review.md`; no `knip`, no new dependency.

## Layout

- `modules/activity/` (`ActivityModule`): `notifications/`, `saved/`: what happens to a person.
- `modules/platform/` (`PlatformModule`): `system/`, `audit/`, `realtime/`, `maintenance/`: what the
  product runs on.
- Every group has `index.ts` that exports only its group module (`IdentityModule`,
  `WorkspacesGroupModule`, `TrackerModule`, `ActivityModule`, `PlatformModule`, `AdminModule`).
  Features still import a feature folder (`@modules/platform/audit`), never a group index.
- `AppModule`: `ConfigModule`, `LoggerModule`, `EventsModule`, `PrismaModule`, `RedisModule`,
  `QueueModule` and the six groups; the groups come in the order of the old controllers, so the
  OpenAPI document keeps its order but for `audit`.
- ESLint: the `RealtimeService` import ban now exempts `platform/platform.module.ts` (it imports
  `RealtimeModule`) instead of `app.module.ts`.
- Barrels: the exports no one imports outside their folder go (`LabelRow`, `TaskNotificationRow`,
  `NotifyJobData`, `NotifyJobName`, `LogDestination`, `CounterState`, `ServerAdmin`, `toResetUrl`
  and the unused services found by the script), checked over `src` and `tests`.
- Tests mirror the groups: `tests/{unit,e2e,integration}/{activity,platform}/...`; relative paths to
  `support/` are fixed.

## Steps (commits)

1. This plan.
2. `refactor:` the move with `git mv`, the group modules and indexes, `AppModule`, the ESLint
   exception, the moved tests.
3. `refactor:` the unused barrel exports.
4. `docs:` the decision record (the number of groups; supersedes the count and the "no index" part
   of `api-domain-groups`), `ai/rules/architecture/api.md`, `workspace-and-folders.md`,
   `testing/tdd-and-kinds.md`, `ai/map/api/folders/*`, the playbook paths, the barrel line of
   `self-review.md`.

## Verification

API eslint, typecheck and tests between commits; the full chain once, last; the API integration
suite on a throwaway Postgres and Redis; curl of notifications, saved, health, audit and admin jobs
with `401` and `404` on my own ports.
