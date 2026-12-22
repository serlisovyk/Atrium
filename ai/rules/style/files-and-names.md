# Style: files and names

## Files and names

- Files and folders are kebab-case.
- A file carries its role as a suffix: `task.service.ts`, `task.repository.ts`,
  `task.controller.ts`, `task.module.ts`, `task.schema.ts`, `task.query.ts`, `task.dto.ts`,
  `task.swagger.ts`, `task.tools.ts`, `task.sql.ts`, `all-exceptions.filter.ts`; `app.setup.ts`
  holds `setupApp`. The suffix is singular (never `tasks.services.ts`), except the three roles that
  hold several things in one file: `errors.constants.ts`, `config.types.ts` and `config.utils.ts`,
  never `.constant.ts`, `.type.ts` or `.util.ts`.
- A type has its own `<name>.types.ts` in the `types/` folder: it does not share a file with the
  schema or the constant it is inferred from. A local alias (`type Role = Workspace['role']`) is no
  exception: a type both apps need is exported from `packages/shared` (`WorkspaceRole`). In
  `apps/api/src/shared` each role has its folder: `constants/`, `types/`, `utils/`; a type never
  sits in `utils/`. A `*.repository.ts` holds only its class: its selects and row types are in the
  module's `constants` and `types` files.
- **ESLint enforces in `apps/api/src`:** an `interface` or a `type` only in `*.types.ts`; a
  top-level `UPPER_CASE` constant only in `*.constants.ts`, `*.swagger.ts`, `*.tools.ts`,
  `*.sql.ts`, `*.config.ts`, `*.content.ts`; a zod schema is never built inline or in a utils or
  service: a call of `z.*` lives in a `*.schema.ts` (or `packages/shared`), which holds no constant
  (its messages and limits are in the `*.constants.ts`); no top-level function in a `*.service.ts`,
  `*.repository.ts`, `*.controller.ts` or `*.guard.ts`: it goes to the `*.utils.ts`.
- **`*.constants.ts` goes in groups, in this order:** `*_MESSAGE`, scalars and limits, option
  objects, enum objects and roles, `*_SELECT`, `*_ORDER`, queues and DI tokens, `*_BUS_EVENT`; a
  constant that reads another stays below it.
- **Utils:** the mappers `to*` stay in `<name>.utils.ts`. A utils file over 300 lines splits by
  meaning (`tasks-move.utils.ts`, `tasks-where.utils.ts`), never by layer; ESLint checks it
  (`max-lines`, see `architecture/api.md`).
- **Swagger:** the parameters and descriptions several modules use are in
  `shared/constants/swagger.constants.ts`; a `*.swagger.ts` or `*.tools.ts` holds only the constants
  of its own routes.
- A component and a hook have no suffix: `task-card.tsx`, `use-task-form.ts`. A component's styles
  sit next to it as `task-card.module.css`.
- **Every unit has its own folder**: a component, a hook, a utility, a store, one exported function
  or hook per file. The hooks of a unit live in its `hooks/<name>/`
  (`menu/hooks/use-menu/use-menu.ts`), its pure helpers in `utils/<name>/`; a helper several units
  share goes to the package's `src/utils/` (`packages/ui/src/utils/place-popover/`). A default value
  is a named constant (`DEFAULT_THEME`).
- **Exception, the schemas of `packages/shared`:** a schema is not a unit with a folder. A topic
  keeps one file per resource, `schemas/<resource>.schemas.ts`, with its test beside it
  (`<resource>.schemas.spec.ts`, a `describe` per schema), and the `z.infer` types of the resource
  in `types/<resource>.types.ts`. The suffix is plural, like `errors.constants.ts`. Constants and
  utilities keep their folders (decision `shared-schema-file-per-resource`): a schemas file holds no
  constant, a `refine` option included (`SPRINT_DATES_ORDER_ISSUE` lives in `constants/`).
- **Exception, the queries file of a web feature:** every hook of the feature is exported from
  `queries/<feature>.queries.ts`, with its spec and an `index.ts`.
- **Exception, the schemas of a web feature:** the same rule, one file per feature,
  `schemas/<feature>.schemas.ts` with `<feature>.schemas.spec.ts` beside it.
- A test of `apps/web`, `packages/shared` or `packages/ui` sits next to the file it covers and
  repeats its name: `task-card.spec.tsx`. API tests live in `apps/api/tests/` by kind
  (`ai/rules/testing/`).
- Names in code: types, classes and components PascalCase, functions camelCase verbs, hooks
  `use<Name>`, constants `UPPER_SNAKE_CASE`, zod schemas camelCase with a `Schema` ending
  (`healthResponseSchema`) and their types without it (`HealthResponse`). A name is whole words, a
  query parameter too: `searchTerm`, never `q`; never one letter, tests included (`harness`, never
  `h`).
