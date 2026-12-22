# Pagination of lists without a limit

**Goal:** MY-739. The spec is `ai/superpowers/specs/2026-12-19-my-739-list-pagination.md`. Author's
decisions (2026-12-19): projects, workspace members and the board are out of scope (a separate
task); the project members autocomplete is paginated with a cursor, no exception is added to
`ai/rules/database.md`. No decision record is reversed; the shape is that of the comments
(`taskCommentsQuerySchema`).

## Author's answers on the two open points

1. **Task links are capped, not paged.** `TASK_LINKS_MAX = 100` in `packages/shared`, the size of
   `TASK_LABELS_MAX`, the other per-task set: nobody reads more links than that and the detail keeps
   one grouped list. `POST …/links` counts the links of both ends and answers `409` with
   `ERROR_CODE.TASK_LINKS_LIMIT` (a `ConflictException` with `code`, as `SAMPLE_KEYS_EXHAUSTED`
   does): a limit is a conflict with the current state, not a malformed request. The code joins
   `ERROR_CODE` and the list in `ai/rules/api.md`. No new route; the task detail and the answer of
   `POST` do not change.
2. **The sidebar «Обране»** asks `kind=project` and walks the pages (100 each) up to `total`;
   «Збережене» uses «Показати ще».

## Found while coding: the trash needs a column

The trash lists only the tasks deleted by themselves, not those that went with a parent. Prisma
cannot compare `task.deletedAt` with `task.parent.deletedAt` in a `where`, so a page cut in SQL
would be wrong. The fix is a column `tasks.deleted_with_parent` (`Boolean @default(false)`): the
cascade delete sets it, a restore clears it, the trash filter reads it. The migration backfills it:
a subtask whose `deleted_at` equals its parent's gets `true`. Checked on rows (deleted with the
parent, earlier than the parent, live) and on an empty database. This is growth of the scope of this
task, kept because paging the trash is not possible without it.

## Changes

1. **Shared**: per list the constants `*_PAGE_MAX`, `*_PAGE_SIZE_DEFAULT`, `*_PAGE_SIZE_MAX`, a
   query schema, and `total`, `page`, `pageSize` in the answer; members: `cursor` and `nextCursor`;
   `TASK_LINKS_MAX`, `TASK_LINKS_LIMIT`. Specs of the schemas first.
2. **API**, list by list, test first (e2e on the fake Prisma, members and the link limit also on the
   integration suite): second page, empty page, `pageSize` over the maximum and `page=0` → `400`,
   someone else's object → `404`, `401`. Repositories get `skip`/`take` and a `count`; the order
   stays (`SAVED_ORDER`, `INVITE_ORDER`, `TRASH_ORDER`, `TIME_ENTRY_ORDER`, `PROJECT_MEMBER_ORDER`).
   The members page reads `take + 1` rows from a Prisma `cursor` on `userId_workspaceId`. Swagger
   texts drop "the whole list, with no cursor".
3. **Web**, per feature: the service takes the page, the query becomes `useInfiniteQuery` (the
   pattern of `useTaskFeedQuery`), the screen gets «Показати ще». The optimistic patches of the
   saved mutations walk the pages. The onboarding first steps read page 1 of the invites only (they
   test for emptiness). The link form shows `TASK_LINKS_LIMIT`. Specs first; i18n keys in both
   locales.
4. **Docs** (`docs:` commit): `ai/rules/api.md` list of codes, `README.md`/`ai/map/` where they
   describe these lists.

## Order and verification

Shared + API per list in one commit each with their tests; web per feature after its API; docs last.
The checks of `AGENTS.md`; the integration suite on throwaway containers; curl of every changed
route (pages, over the maximum → 400, 401, foreign → 404, the link limit → 409); the browser at
desktop and 390 px, keyboard and mouse, both schemes, over lists longer than one page, and the
«Обране» sidebar.
