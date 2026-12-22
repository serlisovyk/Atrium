# The database rule: `ai/rules/database.md`

**Goal:** MY-727. One rules file for the schema, its migrations and the Prisma queries, so the
points that repeat in every task with data (N+1, pagination, selected fields, indexes) are written
once and the load-test stage has a list to check against. Docs only: no code changes, no spec (no
observable behavior changes).

**Decisions:** none new. The rule follows `prisma-orm`, `repository-per-model`,
`transactions-through-run-transaction` and `soft-delete-with-an-explicit-filter`. No record for
expand → backfill → contract: it is the standard way and nobody proposed the alternative; the rule
states it and that is enough (to be added if the author wants one).

## Author's answers (issue, 2026-12-18)

1. `database.md` takes the migration line and the model field order out of
   `ai/rules/architecture/api.md`; that file keeps a link to the new rule. No line is lost.
2. Violations found in the code are not filed as issues: the executor lists them in the report, the
   author reads the list, then the issues are created.

## Design

- **`ai/rules/database.md`**, one file (about 30 lines, well under the 150-line limit), sections
  «Migrations» and «Queries».
  - Moved verbatim from `architecture/api.md`: "The schema changes only through a Prisma migration
    committed to the repo" and "Field groups are separated by a blank line: …". The other
    schema-format lines there (one model per file, ids, `Timestamptz`, naming, enums) stay: the
    author named only these two.
  - Migrations, as the issue lists: one migration per change with a name that says what it does; a
    merged migration is never edited; destructive change in steps (expand, backfill, contract);
    `NOT NULL` on a table with rows with a default or a backfill; explicit `onDelete`; an index
    under every foreign key and every filter or sort of a new query; the migration runs on an empty
    database and on the demo seed; `prisma generate` after it.
  - Queries: no query in a loop; every list is paginated with a maximum page size, or capped on
    write; `*_SELECT` lists only the needed fields; raw SQL has a test; transactions are a link.
  - Not repeated, linked: the page limit (`ai/rules/api.md`, Validation), transactions, raw SQL
    placement and the soft-delete filter (`ai/rules/architecture/api.md`, Data access).
- **Links to the new rule:** `ai/rules/architecture/api.md` (in place of the two moved lines),
  `ai/rules/architecture/README.md` (the list of sibling rules in its intro), `AGENTS.md` «Read
  First», `ai/rules/definition-of-done.md` (API and database). `ai/rules/` has no index file, so
  none is edited.
- **Check against the code** (a read-only audit, nothing fixed): lists without a page, queries in
  loops, reads without a `select`, foreign keys without an index, relations without `onDelete`, raw
  SQL outside `*.sql.ts` and without a test, edited migrations, `NOT NULL` additions without a
  default. The findings go into the report, not into the tracker.

## Steps (each is a commit)

1. `docs:` this plan.
2. `docs:` the rule, the two moved lines replaced by a link, and the references (`AGENTS.md`, the
   architecture README, DoD).

## Verification

- `pnpm format:check`.
- Every relative link in `AGENTS.md` and `ai/` (except `ai/superpowers/`) points to an existing
  file.
- The size limits of `ai/rules/docs.md`; the moved lines are still found, word for word, in
  `database.md`.
