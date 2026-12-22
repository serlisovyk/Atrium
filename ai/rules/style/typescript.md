# Style: TypeScript

## TypeScript

- Strict mode stays on, with `noUncheckedIndexedAccess`: handle the `undefined`, do not assert it
  away.
- No `any`, no `as` cast to silence the compiler, no `@ts-ignore` or `@ts-expect-error` (ESLint
  checks both everywhere). An unknown value is `unknown` and narrowed. `as const` is not a cast and
  is fine. It holds for tests and `tests/support` too: type the helper, narrow with a guard, parse
  with a zod schema, or build a stub with `createStub` (`tests/support/fakes/create-stub.ts`); a
  type test is `expectTypeOf(...).not.toExtend`.
- Type-only imports use `import type` (ESLint enforces it, `verbatimModuleSyntax` needs it). A class
  that NestJS injects is the exception: it is imported as a value, because decorator metadata needs
  it at runtime. No rule is switched off for it: the tsconfig of `apps/api` turns the decorator
  flags on, and the lint rule reads them and skips a file that has decorators (decision
  `nest-decorator-metadata`).
- Types are inferred where they can be: from a zod schema (`z.infer`), from the Prisma client, from
  a function's return. A hand-written type does not repeat one: the row of a Prisma `select` is
  `Prisma.<Model>GetPayload<SelectQuery<typeof X_SELECT>>` (`SelectQuery` from `@common/prisma`),
  never its fields typed again and never an object literal inside the angle brackets. A plain
  interface does not fit there: Prisma needs an index signature, which only `SelectQuery` adds.
- A parameter, a return value or a property of an object shape has a named `interface` (or an
  inferred type), never an inline object type literal (ESLint enforces it in `apps/api/src`), a
  destructured parameter included (never `({ a, b }: { a?: string })`: `(dates: SprintDates)`,
  destructured in the body). An object type that adds fields to another is `interface X extends Y`,
  never `Y & { … }` (ESLint enforces it); when `Y` is a union, the fields are an interface of their
  own and `type X = Y & Target`.
- **An `interface` or a `type` of the API is declared in a `*.types.ts`** (or a `.d.ts`), never in a
  utils, service or other file (ESLint enforces it in `apps/api/src`).
- **A signature destructures at most one field** (`@Param() { id }: Dto`): two or more take a named
  parameter (`request`, `query`, `row`, `context`) destructured on the first line of the body.
  Callbacks keep `({ id, title }) =>`. Several destructurings at the top of the body are one run,
  with no blank line between them.
- **A returned `where` has a return type, not `satisfies`.** No signature takes a Prisma client: a
  service reads `this.prisma.db` (`ai/rules/architecture/api.md`, Data access).
- `interface` for object shapes such as props (ESLint enforces `consistent-type-definitions`);
  `type` for unions, mapped and inferred types. `interface` is also how declaration merging is done
  (i18next resources, the router `Register`).
- **Props live in the shared `types/`** of the feature or package: `types/<unit>.types.ts` and
  `types/index.ts`; a component file holds no `interface`. A union of literals is its own `type`
  there (`type ButtonVariant = 'primary' | 'secondary' | 'ghost'`). The interface of a store's state
  (`ThemeState`) lives there too. Props that are only `children` use `PropsWithChildren` and need no
  interface.
- **Module augmentation lives in a `.d.ts`**, never named after a sibling `.ts` file, which
  TypeScript would take it for the output of: `i18next.d.ts` next to its setup, `register.d.ts` in
  `app/types/` (the router registration imports `router` from `app`, which `shared` must not do).
- **Stored data is validated by zod.** A value read from `localStorage` passes a zod schema; an
  unknown value falls back to the default. `localStorage` is touched only through `storage` of
  `shared/utils/local-storage` (`read` with a zod schema, `write`, `remove`), never with a `try` /
  `catch` of its own.
- An unused parameter starts with `_`.
