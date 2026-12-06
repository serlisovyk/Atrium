# Shared schemas: a file per resource

Date: 2026-12-06 · Status: accepted

## Context

The rule "every unit has its own folder, one export per file" was written for components and hooks,
which have neighbours (a style module, a test, `hooks/`). A zod schema of three to ten lines has none:
each lived in `schemas/<name>-schema/` with its test and an `index.ts`, and its type in another file,
so `packages/shared` had more than 200 files for about 740 lines of code and an import went through
three barrels.

## Decision

- In `packages/shared` a topic keeps `schemas/<resource>.schemas.ts` (the schemas of one resource, with
  the field schemas they are built from), its test beside it, and `types/<resource>.types.ts` with the
  `z.infer` types. A big topic is split by resource (`workspace` and `member`, `auth` and `password`),
  a small one has a single file.
- `constants/` and `utils/<name>/` keep their folders: a utility is a real unit with its own test.
- Inside a topic a file imports its neighbour directly; across topics the import goes through the barrel.
- The rule "a folder per unit" stays in force in `apps/web`, `apps/api` and `packages/ui`.

## Consequences

- A schema is found by its resource, and a new one is a few lines in an existing file.
- The suffix is plural (`.schemas.ts`), the exception `style.md` already makes for files that hold
  several things.
- A spec file holds several `describe` blocks; a fixture two schemas both need under one name is
  renamed after what it is.

## Rejected

- The type next to its schema in one file: one rule for the whole repo is that a type lives in
  `types/<name>.types.ts`.
- One file per topic with no role folders: the role folders (`schemas/`, `types/`, `constants/`) are the
  same in every topic and in the web features.
