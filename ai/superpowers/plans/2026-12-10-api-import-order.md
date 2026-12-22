# Import order in the API, checked by ESLint

**Goal:** MY-612: the import order of `apps/api` is enforced by the linter and ordered by the role
of the file, not alphabetically and by eye. Refactoring only: the behavior and the API contract do
not change, so there is no spec. First issue of the stage «12. Порядок в API».

**Decisions:** `nest-decorator-metadata` (an injected class stays a value import: the rule reorders
lines and never touches `import` / `import type` keywords or names),
`relative-imports-inside-a-feature` (which import is relative stays as it is).

## Author's decisions (2026-12-10, final)

- Plugin: `eslint-plugin-perfectionist`, `sort-imports`, for the files of `apps/api` only.
- Groups: `node:*` built-ins first, then `@nestjs/*`, the other packages alphabetically,
  `@atrium/*`, aliases (`@app/module` → `@modules/*` → `@common/*` → `@shared/*`), `../`, then `./`
  siblings.
- Siblings by role, in this order: `module`, `controller`, `generated` (a path into a `generated/`
  folder), `gateway`, `service`, `dto`, `decorator`, `guard`, `filter` / `middleware` / `exception`,
  `schema`, `swagger`, `config`, `constants`, `types`, `utils`; then every other sibling (another
  role, or none), alphabetically.
- One block: no blank line between the groups. `import type` lines are ordered by their path like
  value imports.
- Out of scope: `apps/web`, `packages/*`; the order of names inside one import.

## Plugin check (done before this commit)

- `eslint-plugin-perfectionist` 5.14.0 declares `eslint ^8.45 || ^9 || ^10` as peers: it loads in
  the flat config of the repo (ESLint 10.16, `typescript-eslint` 8.74) and reports without errors.
- A role suffix is expressed by `customGroups` with an `elementNamePattern` on the module path
  (`^\./[^/]+\.(service)$`); a custom group has no `type` modifier, so an `import type` line falls
  in the same group as the value import of its path. `newlinesBetween: 0` makes the groups one
  block. The rule never reorders names inside braces and never splits or merges imports (that is
  `sort-named-imports`, which is not enabled).

## Steps

1. This plan.
2. `build:` the plugin as a root dev dependency and its configuration for `apps/api/**/*.ts` in
   `eslint.config.js`. `pnpm lint` is red on `apps/api` until step 3.
3. `style:` `pnpm lint:fix` over `apps/api` (`src` and `tests`), nothing edited by hand.
4. `docs:` "Import order" in `ai/rules/style.md` (the order for the API and that ESLint checks it;
   `apps/web` and the packages stay review-only), the root tooling line in `ai/map.md`, a decision
   record.
5. `.lintstagedrc.json` already runs `eslint --fix` on staged `*.ts` files, which applies the rule:
   checked by staging a file with the old order.

## Verification

- A file of `apps/api` with the old order fails `pnpm lint`; `pnpm lint:fix` fixes it.
- The whole suite of `AGENTS.md`, then the integration tests on throwaway containers, the built API
  started once, and its `/openapi.json` compared with the one built from `main` before the change:
  they must be identical.
