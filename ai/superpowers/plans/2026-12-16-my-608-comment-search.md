# Search over comments

**Goal:** MY-608. A `comments` group in `GET /api/v1/workspaces/:slug/search` and in the `Ctrl+K`
palette, and a jump from a result to the comment in the feed. The behavior is in
`specs/2026-12-16-my-608-comment-search.md`.

**Decisions:** the record `2026-12-15-postgres-full-text-search.md` covers the mechanism (a
generated `tsvector`, `simple`, a GIN index, the access inside the SQL); no new record.
`repository-per-model-access-leaf`: the search repository already reads tasks, projects and
statuses, it reads `task_comments` and `users` the same way.

## Author's answers (issue, 2026-12-16)

1. A comment of a task in the trash is not found; comments have no soft delete. A guest finds
   comments of their projects only.
2. The web part is in this task: the group «Коментарі» in the palette, `Enter` opens the task and
   marks the comment.
3. The anchor is `#comment-<id>`: the task dialog is a route with path params and no search params
   of its own, so the hash is the fit.
4. The migration is a generated `search` column (`tsvector`, `simple`) and a GIN index on
   `task_comments`, as for tasks.

## Design

- **Migration** (hand-written SQL): `task_comments.search` as `to_tsvector('simple', body)` stored,
  GIN on it. The Prisma model declares it as `Unsupported("tsvector")` with the introspected default
  and `@@index([search], type: Gin)`.
- **Shared:** `searchCommentSchema` (author as `taskFeedUserSchema`, `task` picked from
  `taskSchema`, project, `isArchived`, `fragment`) and `comments` in `searchResponseSchema`; the
  type `SearchComment`.
- **API:** `selectSearchComments` in `search.sql.ts`: a CTE of the best rows with the access
  condition, `tasks.deleted_at IS NULL` and `search @@ tsquery`, then `ts_headline` on the page rows
  only and a `LEFT JOIN users` for the author. The service runs it with the tasks and the projects
  and maps the row like a task; the cutter `toFragment` is reused. No query for `tsQuery === null`
  as before.
- **Web, palette:** `SearchCommentItem` (`kind: 'comment'`), a group id `comments` with
  `search.groups.comments`, `SearchCommentRow` over the existing `SearchRow` (no new CSS),
  `to-search-groups` adds the group, `use-open-search-item` navigates with `hash`.
- **Web, feed:** `useScrollToComment` in `features/tasks` reads `useLocation().hash`, finds the
  entry by the id attribute, asks `loadOlder` while the comment is missing and older pages exist and
  scrolls into view; `TaskComment` takes `id="comment-<id>"` and the `data-row-motion="new"`
  highlight of the UI package, so no CSS is added. `toCommentAnchor` in `features/tasks` is the one
  home of the anchor format, used by the palette too.
- **Fragment:** `ShortWord=0` in the headline options, so that a short first word of a comment
  (`We decided…`) is not cut.
- **CSS budget:** 21.67 of 22 kB; the highlight reuses an existing style. If `pnpm size` fails, stop
  and ask.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the shared schema and type for a comment result, with the schema spec.
3. `feat:` the migration, the Prisma model, the SQL, the service and the swagger, with the
   integration spec written first and seen red, and the e2e spec over the fake updated.
4. `feat:` the `comments` group in the palette (fixture, stub, rows, group, open with the hash),
   with the specs written first.
5. `feat:` the feed scrolls to and marks the comment of the hash, with its spec written first.
6. `docs:` README, the maps, the decision record line if the mechanism text needs it.

## Verification

- The checks of `AGENTS.md` and `pnpm size`; the API integration suite after `migrate deploy` on a
  throwaway PostgreSQL.
- The integration spec covers: a word of a comment, the fragment marked, the task in the result, a
  guest of another project, a trashed task, an archived project at the end, the limit, the author
  gone.
- By hand: curl as the owner, the guest, the error cases; in the browser the palette and the jump at
  desktop width and 390 px, keyboard and mouse, light and dark, a comment on an older page of the
  feed.
