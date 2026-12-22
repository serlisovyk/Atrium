# Style Rules

Prettier decides the formatting (`pnpm format`) and ESLint the type-aware checks (`pnpm lint`);
these are the rules they do not. React specifics are in `ai/rules/react/`, CSS in `ai/rules/css.md`.

## Files

- [Style: TypeScript](typescript.md): strict mode, no escapes from the type checker, inferred and
  named types, props, stored data.
- [Style: general](general.md): comments, control flow, guards, naming of values, constants, blank
  lines, functions, scripts.
- [Style: files and names](files-and-names.md): kebab-case, role suffixes, a folder per unit and its
  exceptions, test placement, names in code.
- [Style: imports and exports](imports-and-exports.md): named exports, relative or alias imports,
  import order, barrels.
