# Shared: paged schemas of admin, audit and comments through `pagination`

**Goal:** MY-791. After MY-739 `packages/shared/src/pagination` holds `pageQuerySchema` and
`pageMetaSchema`, but three lists still carry their own copy of the same `page` / `pageSize` /
`total` fields. They are rebuilt on the common module. No spec: the API contract (names, defaults,
limits, error codes) does not change.

## Facts found

| List                 | page max | pageSize default | pageSize max | vs `pagination`                  |
| -------------------- | -------- | ---------------- | ------------ | -------------------------------- |
| admin users          | 10 000   | **20**           | 100          | default differs                  |
| audit events         | 10 000   | **20**           | 100          | default differs                  |
| task comments        | 10 000   | 50               | 100          | same, `pageQuerySchema`          |
| tasks (`tasksQuery`) | 10 000   | 50               | 100          | same numbers, `page` is optional |
| project members      | cursor   | 20               | **50**       | cursor, not pages: out           |

Common: `LIST_PAGE_MAX` 10 000, `LIST_PAGE_SIZE_DEFAULT` 50, `LIST_PAGE_SIZE_MAX` 100.

## Author's answers (2026-12-20, final)

- Option A for the own default of 20 (decision 1), the flat response shape (decision 2) and the web
  search schemas on `LIST_PAGE_MAX` are approved as written below.
- `tasksQuerySchema` keeps its optional `page` (decision 3), and its `TASKS_PAGE_*` constants are
  replaced by the common `LIST_*` ones (same numbers): one small commit.

## Decisions of the plan

1. **Own default of 20 (admin, audit).** A parameter of the common schema, not a copy:
   `createPageQuerySchema( pageSizeDefault = LIST_PAGE_SIZE_DEFAULT)` in `pagination`;
   `pageQuerySchema` becomes `createPageQuerySchema()`. Admin and audit call it with their own
   constant (`ADMIN_USERS_PAGE_SIZE_DEFAULT`, `AUDIT_EVENTS_PAGE_SIZE_DEFAULT`, 20: their tables
   show 20 rows), then `.extend` their filters. Comments use `pageQuerySchema` as it is. Rejected:
   `pageQuerySchema.extend({ pageSize })` per list, it repeats the `int().min(1).max()` chain, the
   thing this task removes.
2. **Response meta.** `pageMetaSchema.extend({ users: ... })` (and `events`, `comments`): the flat
   shape `{ items, total, page, pageSize }` stays. The old response `page`/`pageSize` had no
   `min(1)`; the common meta has it, and a real answer is always at least 1.
3. **`tasksQuerySchema` stays as it is.** Its `page` is optional on purpose: no `page` means the
   whole filtered list for the board-like views, a page means the table. `pageQuerySchema` defaults
   `page` to 1, so it would change the contract. Its `TASKS_PAGE_*` constants are replaced by
   `LIST_PAGE_MAX`, `LIST_PAGE_SIZE_DEFAULT`, `LIST_PAGE_SIZE_MAX` (same numbers).
4. **Constants.** Deleted: `ADMIN_USERS_PAGE_MAX`, `ADMIN_USERS_PAGE_SIZE_MAX`,
   `AUDIT_EVENTS_PAGE_MAX`, `AUDIT_EVENTS_PAGE_SIZE_MAX`, all `TASK_COMMENTS_PAGE_*`. Kept (own
   default): the two `*_PAGE_SIZE_DEFAULT`. The web search schemas of admin and audit read
   `LIST_PAGE_MAX` instead of the deleted max.
5. **Docs.** One line in `ai/rules/api.md` (a paged list goes through `pagination` of
   `packages/shared`), the matching line in `ai/skills/api-endpoint.md`, the map of `packages` if it
   names the schemas.

## Steps

1. This plan, one commit.
2. Test first in `pagination.schemas.spec.ts`: `createPageQuerySchema(20)` defaults to 20, same
   limits; red. Then the factory; commit `refactor:`.
3. Admin users: query and response through the factory and `pageMetaSchema`, constants and web page
   limit; its existing spec stays green unchanged. Commit.
4. Audit events, the same. Commit.
5. Task comments through `pageQuerySchema` and `pageMetaSchema`; constants deleted. Commit.
6. `tasksQuerySchema` and the web task list on the common `LIST_*` constants, `TASKS_PAGE_*`
   deleted. Commit.
7. Docs, one `docs:` commit.
8. Checks: `pnpm verify`, `test:integration` on my container, curl of admin users, audit (workspace
   and admin), task comments with errors.
