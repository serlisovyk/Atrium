# Style: imports and exports

## Imports and exports

- Named exports only. The exception is a config file whose tool requires a default export. A route
  file of `apps/web/src/app/routes/` follows the router plugin: `__root.tsx`, `_shell.tsx` and
  `export const Route` are its names; the file holds only its `Route`, the page is a component of
  `src/pages/`.
- **Relative inside, alias across** (decision `relative-imports-inside-a-feature`). Inside one
  feature, one area of `shared/`, one layer of `app/` or `pages/` or `packages/ui` an import is
  relative and goes up at most two levels: `./name`, `../constants`, `../../types`; a folder below
  is imported through its index (`./constants`, `./sidebar`), never through a file inside it, and a
  unit's styles are `./name.module.css`. Across features, layers or `shared/` areas, or deeper than
  two levels, an alias or a package name: `@common/*`, `@modules/*`, `@shared/*`, `@scripts/*`,
  `@tests/*` (the helpers of `apps/api/tests/support`) and, for the tests, `@app/module` in the API;
  `@app/*`, `@pages/*`, `@features/*`, `@shared/*` in the web app, `@ui/*` inside `packages/ui`;
  `@/*` inside `packages/shared`, `@atrium/shared` everywhere. `main.tsx` imports the layers through
  aliases. No file extensions in imports.
- `@/*` is the alias of `packages/shared` for its own `src` (`@/errors/constants`). An app
  typechecks the source of the package, so the `tsconfig.json` of each app repeats that one path,
  pointing at `packages/shared/src`; an app itself never imports through `@/`.
- An alias is declared in the app's `tsconfig.json` and mirrored in its build and test configs in
  the same change.
- **Import order:** packages, then `@atrium/*`, then aliases, then relative parents (`../`), then
  `./` siblings, then styles. Inside the packages, the package of the framework or the tool comes
  first (`react`, `vite`, `@nestjs/*`), then the rest alphabetically. The imports are one block: no
  blank line between the groups, one blank line after the last import. In `apps/web` and the
  packages nothing enforces it, so a review checks it.
- In `apps/api` a relative import deeper than two levels (`../../../`) is an ESLint error
  (`no-restricted-imports`), in `src` and in `tests`.
- **Import order in `apps/api`** is checked by ESLint (`perfectionist/sort-imports`, `pnpm lint:fix`
  applies it; decision `api-import-order-utils-after-swagger`). The groups are the ones above, with
  the Node built-ins (`node:*`) first, then `@nestjs/*`, then the other packages, and the aliases in
  the order `@app/module`, `@modules/*`, `@common/*`, `@shared/*`, `@scripts/*`, `@tests/*`. The
  `./` siblings go by the role of the file: `module`, `controller`, `generated` (a path into a
  `generated/` folder), `gateway`, `mcp`, `service`, `repository`, `sql`, `dto`, `decorator`,
  `guard`, `filter` / `middleware` / `exception`, `schema`, `swagger`, `utils`, `config`,
  `constants`, `types`; a sibling of another role or with none comes after them, alphabetically. The
  `../` imports form levels by the number of `../`, the farthest first, and inside each level go by
  the same roles (without `generated`), the others after them. An `import type` line is ordered by
  its path like a value import. The root `scripts/` keep the same role order for their `./` siblings
  (`utils` before `constants`); there a review checks it.
- **Names inside an import:** the values first, then the `type` names together at the end:
  `import { Catch, HttpStatus, type ArgumentsHost, type HttpServer } from '@nestjs/common'`. A
  module is imported once per file; when every name is a type, the import is `import type { … }`.
  Nothing enforces it, so a review checks it.
- A folder whose index re-exports only components uses `index.tsx`; every other folder keeps
  `index.ts`.
- **A barrel exports only what is imported from outside its folder, a package root only what another
  workspace package imports.** An unused export is removed; a folder that nothing outside imports
  has no index. A test counts as a user only when it imports through the barrel. The files of one
  folder, its spec and its entry included, import each other directly, never through their own
  index.
