# Audit text filter: `q` to `searchTerm`

**Goal:** MY-776. One contract change across `packages/shared`, `apps/api` and `apps/web` in one
branch; the spec is `ai/superpowers/specs/2026-12-19-my-776-audit-search-term.md`. No decision
record applies (the audit search is `2026-12-13-audit-search-by-ilike.md`, its choice of `ILIKE`
stays).

## Changes

1. **Shared** (`audit-event.schemas.ts`): `auditEventsQuerySchema.q` becomes `searchTerm`; the
   schema test follows.
2. **API** (`audit.service.ts`, `audit.sql.ts`, the swagger texts of `admin` and `workspaces`): read
   `searchTerm`. Tests: the unit spec of `audit.sql`, the e2e workspace audit filters, the
   integration `audit-search` suite; a test that `q` no longer filters.
3. **Web** (`features/audit`): the request type, the address schema, `AUDIT_FILTER_KEYS`,
   `CLEARED_AUDIT_FILTERS`, `toAuditRequest`, `useAuditFilters` and the stub API rename `q` to
   `searchTerm`; the specs, the `API_QUERY_KEYS` spec and the page specs follow. The router address
   of both screens uses `searchTerm`.
4. **Docs** (`docs:` commit): `ai/superpowers` older audit spec and plan texts stay as the archive;
   the `ai/skills/self-review.md` API style line gets "a query parameter named by whole words
   (`searchTerm`, not `q`)".

## Point 5: other `q` parameters (report, not renamed)

`rg "\bq\b"`: the workspace search schema (`packages/shared/src/search`, MY-606/608/609, used by the
palette) and the help route search of the web (`/help?q=`) still use `q`. Reported to the author,
not renamed here.

## Order and tests

Test first and red: the shared schema spec, then the e2e audit and integration tests with
`searchTerm` fail; the shared and API change in one commit with their tests (the API cannot build
without the schema), the web in a second commit with its specs, docs last. Each commit builds and
passes `pnpm test`.

## Verification

The checks of `AGENTS.md`; the integration suite on throwaway containers; curl of both endpoints
with `searchTerm`, an empty value (400), no token (401), a foreign workspace (404), and `q` ignored;
the browser: both logs at desktop and 390 px, keyboard and mouse, both schemes.
