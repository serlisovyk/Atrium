# API: `@tests/*` alias instead of `../../../` in the tests

**Goal:** MY-777. The rule of `ai/rules/style/imports-and-exports.md` lets a relative import go up at
most two levels, but ~810 imports in `apps/api/tests` reach `support/` through `../../../` and
`../../../../`. The tests get an alias and the rule becomes a lint error. No behavior change, no spec,
no author's questions (decision `relative-imports-inside-a-feature` already says «alias beyond two
levels»).

## Decisions of the plan

1. **Alias** `@tests/*` → `./tests/*` in `apps/api/tsconfig.json`. Vitest already takes the paths from
   it (`resolve.tsconfigPaths`), both projects (unit, integration) extend the root config; the swc
   plugin does not rewrite paths, the Vite resolver does. `nest build` (swc, `sourceRoot: src`) emits
   only `src`; checked by a build that `dist` holds no `tests`.
2. **Rewrite** by a script: every specifier with three or more `../` in `apps/api/tests` becomes
   `@tests/<path under tests>` (`import`, `vi.mock`, dynamic `import()`); `src` has none. Then
   `eslint --fix` for the order.
3. **ESLint:** `alias-tests` group (`^@tests/`) after `alias-scripts` in `perfectionist/sort-imports`;
   `no-restricted-imports` pattern `../../../*` for `apps/api/**/*.ts` (merged with the realtime
   restriction of `src`, which is a separate block that overrides the same rule for those files: the
   pattern list is repeated there).
4. **Docs:** the alias in the list of `imports-and-exports.md` (twice: aliases, API order) and a line
   in `testing/structure-and-mocking.md`; `ai/map/` if it lists the aliases.

## Steps

1. This plan and its index line, one commit.
2. `refactor:` alias in `tsconfig.json`, the group in ESLint, the rewrite of the imports, the
   `no-restricted-imports` check, in one commit (the check fails until the rewrite).
3. `docs:` rules and map.
4. Checks: `typecheck`, `lint`, API unit tests between commits; `nest build` without `tests` in `dist`;
   the whole `test:integration` on `atrium-pg-777` (15777) and `atrium-redis-777` (16777); self-review;
   `pnpm verify` once. No endpoint changes, so no curl.
