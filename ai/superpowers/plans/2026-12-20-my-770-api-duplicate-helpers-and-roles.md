# API: duplicate helpers, constants and roles

**Goal:** MY-770. The same helper is written two or three times across the API; four role arrays are
one array, and "editor" means two things. Each helper gets one home and one test. No spec: the
behavior does not change.

## Author's answers (2026-12-20, final)

- The shared role constant is `NON_GUEST_ROLES` in `workspaces/access`, next to
  `WORKSPACE_EDITOR_ROLES`. "Editor" has one meaning, owner + admin; module role arrays become
  references to the shared ones.
- `ai/skills/self-review.md` gets three lines: import order in every package, lines in `ai/` no
  wider than their neighbours (≤ 100), one fact one home (`ai/rules/docs.md`, a skill points to the
  rule).

## State found

MY-769 already removed some of the task's list: `DAYS_IN_WEEK` is gone, `takeId` has one definition,
`ROLE_ORDER` does not exist any more. What is left, and its single home:

| Helper                                                                                       | Home                                                                                                                                                  |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toNameKey` (labels, task templates)                                                         | `shared/utils/name.utils.ts` (tasks, labels and templates use it)                                                                                     |
| label ids of rows (`toLabelIds`, two inline copies in templates)                             | `shared/utils/id.utils.ts` (a labels import would close a cycle)                                                                                      |
| `toParentIds`, `toUserIds`, tail of `toPersonIds`, `[...new Set(ids)]` of the name lookups   | `shared/utils/id.utils.ts`: `toDistinctIds`                                                                                                           |
| `pick` (templates) = `toParentId` (tasks)                                                    | `shared/utils/pick.utils.ts`: `pickSent`                                                                                                              |
| `weekOf` (tasks) and `toWeekStart` (analytics)                                               | `shared/utils/date.utils.ts`: `toWeekStart`; `weekOf` calls it                                                                                        |
| `DATE_ONLY_LENGTH` of the sample project, `toSampleDueDate` by hand                          | the constant of `shared/constants`; `addDays(toDateOnly(now), day)`                                                                                   |
| `toSprintOn` (time report), `toStateAt` (sprint charts)                                      | `shared/utils/timeline.utils.ts`: `toValueOn`, called by both                                                                                         |
| task key by hand in the time report                                                          | `toTaskKey` of the tasks index                                                                                                                        |
| id → name map inline four times, the summary map of the audit and the trash                  | `UsersService.findNameMap` / `findSummaryMap`                                                                                                         |
| role arrays, `TASK_TRASH_PURGE_ROLES`, `isWorkspaceEditor` rewritten in `workspaces.service` | `NON_GUEST_ROLES`, `WORKSPACE_EDITOR_ROLES`, `isWorkspaceEditor`                                                                                      |
| `Task not found` / `Project not found` in `saved.constants.ts`                               | `shared/constants/not-found.constants.ts`: two modules and a third that reads them need them, and no module index may carry them without a Nest cycle |
| `'insensitive'` literal in `tasks-where.utils`                                               | `Prisma.QueryMode.insensitive` as the two other places                                                                                                |

## Verification

Each moved helper's test lives once, at the new place, and is written (red) before the code that
uses it; the permission tests of labels, sprints, tasks, templates stay unchanged and green. At the
end `pnpm verify`, the integration suite, and curl of create by owner, admin, member and guest, time
report, workload, trash, sample project, 401 and another workspace's 404.

## Steps

1. `refactor:` name keys and label ids (labels owner), distinct ids, `pickSent`.
2. `refactor:` week start, sample project dates, timeline step, task key of the time report.
3. `refactor:` one lookup of user names.
4. `refactor:` roles (`NON_GUEST_ROLES`), the repeated messages and `insensitive`.
5. `docs:` the three lines of `self-review.md`, the role naming in `ai/rules/architecture/api.md`,
   maps.
