# API: constants in group order, selects as constants, row types from Prisma

**Goal:** MY-771. The `*.constants.ts` files of `apps/api/src` follow the group order of
`ai/rules/style/files-and-names.md`; a `select` or `orderBy` that is not unfolded into a scalar is a
constant; no row type of a query repeats the fields of its `select`. No behavior change, no spec.

## Author's answers (2026-12-20, final)

- ESLint for the order of groups: the agent decides (below). No question to the author.
- The task is merged on its own, apart from MY-804 and MY-743, with its own check of `main`.

## Decision: the order of groups stays in `self-review`, no ESLint rule

- `eslint-plugin-perfectionist` (already used for imports) has no rule for top-level `const`:
  `sort-modules` orders classes, functions, interfaces, types and enums only;
  `sort-variable-declarations` works inside one `const a, b` statement.
- Only four of the eight groups have a name pattern (`*_MESSAGE`, `*_SELECT`, `*_ORDER`,
  `*_BUS_EVENT`); scalars, option objects, enum objects and queues or tokens differ by the value,
  not the name. A custom local rule would check half the order and add code to maintain for one
  developer.
- So the line stays in `ai/skills/self-review.md` (it exists already, item 8); this task adds its
  two sibling lines: a `select` by the rule and a row type from `GetPayload`.

## Findings

- 24 of 64 `*.constants.ts` break the order: `*_ORDER` before `*_SELECT` (labels, sprints, statuses,
  comments, links, templates, invites), messages after selects or among scalars (`notifications`,
  `workspace-access`, `task-timers`, `invites`, `jobs`, `maintenance`), enum objects among scalars,
  queues first.
- Exception kept: `SAMPLE_KEYS_EXHAUSTED_MESSAGE` reads `SAMPLE_KEYS.length`; a constant cannot move
  above the one it uses, so `sample-project.constants.ts` stays as it is.
- `realtime.constants.ts` is not touched (MY-743 edits it).
- Inline `select` that returns a row (not a scalar): saved (3), password-reset, labels,
  project-access, statuses (2), task cascade (4 calls, 3 shapes), task history, task links, tasks
  (4), watchers (2). Inline `orderBy`: users, sprints, statuses, tasks (`selectLastRank`), task
  purge, members. A `select` that the repository unfolds into a scalar or an array of scalars stays
  inline (`selectIdsInSprint`, `selectLanguage`, the counters).
- A `where` depends on the arguments of the method, so it stays inline; the static ones are already
  constants (`ACTIVE_TASK`, `TRASHED_TASK`).
- Hand-written row types over a Prisma `select` (18): `TaskIdRow`, `TaskSprintRow`, `TaskParentRow`,
  `TaskPoints`, `SprintTask`, `AssignedTask`, `WatcherRef`, `WatchedRef`, `StatusCategoryRow`,
  `StatusRankRow`, `LabelIdRow`, `ProjectArchivedRow`, `SavedTaskRef`, `SavedProjectRef`,
  `TaskProjectRef`, `TaskEventTaskRow`, `TaskLinkTargetRow`, `RankedStatus` (its
  `RANKED_STATUS_SELECT` already exists). Aggregates, raw rows and pages (`TaskStatusCount`,
  `SearchTaskRow`, `AdminUserPage`) are not Prisma rows and stay.

## Steps (commits, each green on typecheck and the unit tests)

1. This plan and its index line, one commit.
2. `refactor:` every `*.constants.ts` in group order (a script moved the statements, Prettier ran).
3. `refactor:` the inline `select` and `orderBy` of the repositories to constants of their module
   (`SAVED_TASK_REF_SELECT`, `LABEL_ID_SELECT`, `STATUS_RANK_DESC_ORDER`, `TASK_ASSIGNMENT_SELECT`
   ...; the cascade module gets a `task-cascade.constants.ts`, project-access a
   `project-access.constants.ts`).
4. `refactor:` the 18 hand-written row types become
   `Prisma.<Model>GetPayload<SelectQuery<typeof X_SELECT>>`.
5. `docs:` two lines of `self-review`, `ai/map` if a file was added, the rule text if a name
   changed.
6. Integration suite (CI env, throwaway Postgres and Redis), curl of one endpoint per touched
   module, self-review, `pnpm verify`.

No new test: a reorder changes nothing observable and a moved query keeps its integration test.
