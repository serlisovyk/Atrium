# The import order of the API is checked by ESLint, by the role of the file

Date: 2026-12-10 · Status: superseded by 2026-12-11-api-import-order-utils-after-swagger.md

## Context

The import order of `apps/api` was kept by review only and was alphabetical, so `./account.constants` came
before `./account.service`. The author wanted an order that reads the same way in every file (the module and
the controller first, the constants and utilities last) and a linter that holds it.

## Decision

- `eslint-plugin-perfectionist` (`sort-imports`) is enabled for `apps/api/**/*.ts` only; the order itself is in
  `ai/rules/style.md`. The roles are matched by the file suffix with `customGroups`, for `./` siblings and for
  `../` imports at each level, so a new role is one more entry in `eslint.config.js`.
- `apps/web`, `packages/shared` and `packages/ui` keep the order by review: this record changes nothing there
  and does not touch `relative-imports-inside-a-feature`.
- The rule moves whole lines. It does not sort the names inside braces, split or merge an import, or change
  `import` into `import type`, so `nest-decorator-metadata` holds.

## Consequences

- A new file of the API gets its imports ordered by `pnpm lint:fix` and by lint-staged on commit.
- A sibling with a role that is not in the list (`cookie`, `adapter`, `setup`) sits after the listed ones until
  the list is extended.
- Rejected: a local rule (code to maintain for what the plugin already does).
