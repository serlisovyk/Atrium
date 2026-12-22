# API: split the services over 300 lines, a lint ceiling for `src`

**Goal:** MY-806. `ai/rules/architecture/api.md` says a service that outgrows about 300 lines splits
by scenario, `ai/rules/style/files-and-names.md` says the same of a utils file, and nothing enforces
it: four services are longer (`members.service.ts` 341, `task-timers.service.ts` 309,
`workspaces.service.ts` 307, `projects.service.ts` 304). Each is split by scenario and `max-lines`
makes a new long service or utils a `pnpm lint` error. Behavior unchanged: no route, response, error
or event changes.

## Counts before (`main`, bb1827bc9)

| Suite                                              | Test Files | Tests |
| -------------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e)       | 273        | 3251  |
| `pnpm --filter @atrium/api test:integration` (all) | 90         | 730   |

`Tests` of both suites must stay exactly the same after; only `Test Files` grows, by the new specs.

## Author's answers (2026-12-21), final

- Lines are counted as MY-781 counted the tests: ESLint `max-lines` by default (blank lines and
  comments included, 300 itself passes, 301 fails), for `apps/api/src/**/*.service.ts` and
  `apps/api/src/**/*.utils.ts`; generated Prisma code is outside the check.
- The existing specs of the four services are neither renamed nor moved nor restyled; they are
  touched only where the split forces it (a provider in a testing module, an import). A new service
  gets a new spec beside them. MY-782 runs in parallel over the same specs and rebases after this
  task, which merges first.

## Decisions

- **The check:** one config block
  `files: ['apps/api/src/**/*.service.ts', 'apps/api/src/**/*.utils.ts']` with `max-lines` of 300
  (`API_SRC_MAX_LINES`), next to the block of the tests. The generated Prisma client
  (`common/prisma/generated`) has no `*.service.ts` or `*.utils.ts` file, so no ignore is needed;
  nothing in `src` is exempt. Today only `task-templates.service.ts` (exactly 300) sits at the edge;
  it passes.
- **A split follows the scenario and keeps the public API of the class:** the controllers, the other
  modules and the existing specs keep calling the same methods; what moves is a scenario with its
  own helpers. Where a public method of a service has no unit spec (`MembersService.changeRole`,
  `WorkspacesService.create`) it moves with its helpers and the controller calls the new service;
  where it has one (`TaskTimersService.close*`, `ProjectsService.create`) only the private part
  moves, so the spec only gains a provider.
- **When is a one-or-two-method part worth its own service?** When it is a scenario with its own
  helpers and its own dependencies, so the original service also drops constructor parameters and
  imports; not when it is a bare method whose move saves a few lines (then the service is shortened
  otherwise). All four parts below are such scenarios (three or four methods, three of them also
  take dependencies off the original).
- **A helper two services need lives once, with its owner** (`ai/rules/architecture/api.md`):
  `MembersService.find` becomes public for `MembersRoleService`; `toSlugTakenException` goes to
  `workspaces.utils.ts` (`auth.utils.ts` already throws from a util).
- **No `as` casts, no `@ts-expect-error`, no comments** in the new code: MY-782 bans the casts
  repo-wide.

## The four splits

| Service (lines)           | New service                                                | What moves                                                                                                 | Left (about) |
| ------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------ |
| `MembersService` (341)    | `MembersRoleService` (`members-role.service.ts`)           | `changeRole` and its helpers `closeGuestTimers`, `clearGuestAssignee`; the controller calls it for `PATCH` | 228          |
| `TaskTimersService` (309) | `TaskTimersCloseService` (`task-timers-close.service.ts`)  | `closeRows`, `closeRunning`, `close`: turn timer rows into saved time entries; the public `close*` stay    | 252          |
| `WorkspacesService` (307) | `WorkspacesCreateService` (`workspaces-create.service.ts`) | `create`, `createFromRequest`, `createFromName`, `createWorkspace`; the controller calls it for `POST`     | 233          |
| `ProjectsService` (304)   | `ProjectsSetupService` (`projects-setup.service.ts`)       | `assertUnderLimit`, `findSourceProjectId`, `seed`: the checks and the statuses and labels of a new project | 248          |

Each new service is a provider of its module (not exported unless another module needs it), named
after its sibling like `ProjectsArchiveService`. `MembersService` no longer needs
`ProjectGuestsService`; `ProjectsService` no longer needs `StatusesService`, `LabelsService` and
`UsersService`; the existing specs keep providing them (an extra provider is harmless), so they
change only by the new provider where the class under test now injects it (`TaskTimersCloseService`,
`ProjectsSetupService`).

## Tests

- The existing specs stay green and unchanged except the provider lines named above; the number of
  `Tests` of the old suites does not change.
- Each new service gets its own unit spec beside the others, written first and seen failing (the
  service did not exist): `members-role.service.spec.ts`, `task-timers-close.service.spec.ts`,
  `workspaces-create.service.spec.ts`, `projects-setup.service.spec.ts`. They cover the branches the
  move isolates (the guest transitions, a timer under a minute, the slug candidates, the project
  limit and the missing status source). These are the only new `Tests`; the comparison reports the
  old suites' totals separately from the additions.
- The full integration suite runs on `atrium-pg-806` / `atrium-redis-806` with the variables of CI:
  four services move, so no `affected` subset. No route's wiring changes, so no curl pass.

## Steps

1. Plan (this commit).
2. `members`: `MembersRoleService` with its spec, controller and module.
3. `task-timers`: `TaskTimersCloseService` with its spec and the provider in the existing spec.
4. `workspaces`: `WorkspacesCreateService` with its spec, `toSlugTakenException`, controller and
   module.
5. `projects`: `ProjectsSetupService` with its spec and the provider in the existing spec.
6. `max-lines` in `eslint.config.js`; the line in `api.md` and `files-and-names.md`; the map of the
   folders (the `docs:` commit).
7. Definition of done, self-review, one `pnpm verify`, the integration suite.
