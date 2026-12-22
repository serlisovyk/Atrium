# Three behavior rules from the old map: tests and help

**Goal:** MY-740. `ai/map/` stopped holding behavior (`map-is-navigation-only`); three rules of the
web app were left only in git history. Each becomes readable from the names of its tests, and the
two the user sees also from the help (`uk` and `en`). Spec:
`ai/superpowers/specs/2026-12-18-my-740-linked-task-cache.md` (point 1 changes behavior).

**Decisions (author, 2026-12-18):** point 1 is fixed, not kept as a limitation: the cached links of
the other task are invalidated, also in another project, with a test red before the fix; had the fix
been more than a few lines the limitation would have gone to `ai/decisions/` instead. Points 2 and
3: tests named by the rule plus help sections. No decision record is needed.

## Steps

1. **Links of a task of another project.** `useAddTaskLinkMutation` and `useRemoveTaskLinkMutation`
   already invalidate `projectTasks(slug, key)`, which covers the links of tasks of the same project
   (key prefix) but not of another one. After a link is created or removed, also invalidate exactly
   `taskLinks(slug, <project of the other task>, <number>)`: the key is `targetKey` on add, and the
   key of the removed row (read from the cache before the optimistic removal) on remove. Two hook
   tests (`tasks.queries.spec.tsx`), seen failing first.
2. **"My tasks" board.** Rename the existing tests so the rule reads from `it`: a move sets the
   first status (by rank) of the column's category; a column with no status of the category in the
   project of the task is blocked; the order inside a column does not change (the drop-in-own-column
   test also checks the order and moves with `ArrowDown`). One new test: the status comes from the
   project of the task, not another project. For it `stubTasksApi` / `stubMyTasksApi` take
   `projectStatuses` (statuses per project key).
3. **Backlog view.** Rename the `ProjectViewSwitch` tests: the view is an option, and
   `?view=backlog` opens it, only with sprints on; with sprints off the address shows the board.
4. **Help.** Sections "Дошка «Мої задачі»" / "Беклог" (`uk`) and "The "My tasks" board" / "The
   backlog" (`en`) appended to `content/{uk,en}/board.md`.

## Verification

The checks of `AGENTS.md`; the browser at desktop width and 390 px, both schemes: the help page
shows the two sections in both languages; with a link added between two tasks of different projects,
the other task's dialog shows it without a reload.
