# Workspace search and help search: `q` to `searchTerm`

**Goal:** MY-786. One contract change across `packages/shared`, `apps/api` and `apps/web` in one
branch, the shape of MY-776 (`2026-12-19-my-776-audit-search-term.md`); the spec is
`ai/superpowers/specs/2026-12-19-my-786-search-term.md`. No decision record applies. The author's
answers: no alias for `q`; an old `/help?q=` is silently ignored; the `ai/superpowers` archive is
not edited.

## Changes

1. **Shared** (`search.schemas.ts`): `searchQuerySchema.q` becomes `searchTerm`; the schema spec
   follows.
2. **API** (`tracker/search/search.service.ts`): reads `searchTerm`; the swagger text comes from the
   schema. Tests: the e2e `search.e2e.spec.ts` and the integration `search.integration.spec.ts` use
   `searchTerm`; a test that `q` alone is a `400`.
3. **Web**: `features/search` (the service, its spec, the stub API) sends `searchTerm`;
   `features/help` (`help.schemas`, `use-help-query`, `help-search`) keeps `searchTerm` in the
   address; the specs and `help-layout.spec` follow.
4. **Docs**: nothing is left to update (the rule and the self-review line already say `searchTerm`);
   the plan and the spec get their index lines.

## Order and tests

Test first and red: the shared schema spec, then the e2e and integration tests with `searchTerm`
fail. The shared and API change in one commit with their tests, the web in a second commit with its
specs. Each commit builds and passes.

## Verification

The checks of `AGENTS.md`; the integration suite on throwaway containers; curl of the search
endpoint with `searchTerm` (finds), `q` (400), an empty value (400), no token (401), a foreign
workspace (404); the browser: the palette (Ctrl+K) and the help search at desktop and 390 px,
keyboard and mouse, both schemes.
