# The import order of the API is checked by ESLint, by the role of the file, utilities right after swagger

Date: 2026-12-11 · Status: accepted

## Context

`2026-12-10-api-import-order-by-role.md` ordered the imports of `apps/api` by the role of the file and put the
constants and utilities last: `… swagger → config → constants → types → utils`. The author wants the
utilities, which are code, to come before the values and the types they use: `… swagger → utils → config →
constants → types`. Everything else of that record stays.

## Decision

- `eslint-plugin-perfectionist` (`sort-imports`) is enabled for `apps/api/**/*.ts` only; the order itself is in
  `ai/rules/style.md`. The roles are matched by the file suffix with `customGroups`, for `./` siblings and for
  `../` imports at each level, so a new role is one more entry of `API_ROLES` in `eslint.config.js`.
- The roles go `module`, `controller`, (`generated` for siblings), `gateway`, `service`, `dto`, `decorator`,
  `guard`, `filter` / `middleware` / `exception`, `schema`, `swagger`, `utils`, `config`, `constants`,
  `types`; a sibling with another role or none comes after them.
- `apps/web`, `packages/shared` and `packages/ui` keep the order by review: this record changes nothing there
  and does not touch `relative-imports-inside-a-feature`.
- The rule moves whole lines. It does not sort the names inside braces, split or merge an import, or change
  `import` into `import type`, so `nest-decorator-metadata` holds.

## Consequences

- A new file of the API gets its imports ordered by `pnpm lint:fix` and by lint-staged on commit.
- A sibling with a role that is not in the list (`cookie`, `adapter`, `setup`) sits after the listed ones until
  the list is extended.
- Rejected: a local rule (code to maintain for what the plugin already does); the utilities last (they read
  as code of the file, apart from its data and types).
