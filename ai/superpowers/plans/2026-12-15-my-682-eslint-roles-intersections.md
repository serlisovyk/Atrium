# ESLint: repository, mcp and sql roles, no `Y & { … }`

**Goal:** MY-682. No observable behavior changes, so there is no spec. The ESLint way of ordering
imports is the one of decisions `api-import-order-by-role` and
`api-import-order-utils-after-swagger`; nothing in them is reversed.

**Decisions:** none new. A role is one more entry of `API_ROLES`, as the decision says.

## Author's answers (issue, 2026-12-15)

1. `mcp` goes right after `gateway`; `repository` and `sql` right after `service`. `sql` is a
   `x.sql.ts` module with SQL fragments (`audit.sql`, `task-history.sql`, `task-links.sql`).
2. The ban on `Y & { … }` covers all TypeScript of the repo (`apps/*`, `packages/*`); every existing
   violation is fixed here.
3. The task runs alone: no other branch is open.

## Choices made in this plan

- **Rule form:** `no-restricted-syntax` with the selector `TSIntersectionType > TSTypeLiteral`. It
  is added to the shared `TS_FILES` block, and no other `no-restricted-syntax` entry exists in the
  config, so nothing is overridden.
- **The allowed form** (`type X = Y & Fields`, `Y` a union, `Fields` an interface) holds no type
  literal: a throwaway file proves lint accepts it and rejects `Y & { … }`.
- **Violations** are found by the new rule itself, then rewritten as `interface X extends Y`, or as
  the union form.

## Commits

1. `docs:` this plan.
2. `build:` the three roles in `API_ROLES` together with the `pnpm lint:fix` import moves (only
   moves).
3. `refactor:` every existing `Y & { … }` rewritten, so the next commit lands green.
4. `build:` the `no-restricted-syntax` rule.
5. `docs:` roles in `imports-and-exports.md`, the ESLint note in `typescript.md`.

## Verification

The whole gate of `AGENTS.md`; the throwaway proof of the rule is not committed.
