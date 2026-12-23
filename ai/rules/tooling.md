# Tooling Rules

- Package manager: `pnpm` (workspaces), never npm or yarn; the version is pinned in
  `packageManager`; keep `pnpm-lock.yaml`, no other lockfile. Node 24 or newer.
- Packages: `@atrium/shared`, `@atrium/api`, `@atrium/web`, `@atrium/backup`; an app depends on a
  package through `workspace:*`.
- TypeScript stays on 6.0.x until `typescript-eslint` supports a newer one. The strict flags live in
  `tsconfig.base.json`; every package extends it.
- Tooling configs live once in the repo root: ESLint flat config, Prettier (`.prettierrc`),
  Stylelint (`stylelint-config-standard`). `pnpm format` applies Prettier; its `overrides` entry for
  the documents wraps their prose and leaves their code blocks as written.
- Pre-commit: Husky runs lint-staged (`.lintstagedrc.json`): ESLint, Stylelint and Prettier on
  staged files; fix what it reports.
- The full `pnpm lint` runs ESLint with an 8 GB heap: the type-checked run over every package does
  not fit the default of Node.
- Linter cache: `pnpm lint` and `pnpm format:check` keep one in `node_modules/.cache/eslint` and
  `node_modules/.cache/prettier` (not in git; CI starts without it). The cache does not see links
  between files: a type change in file A does not recheck an unchanged file B, CI without a cache
  catches it. To clear it by hand, delete those two folders; nothing resets it automatically.
- Generated files (`route-tree.gen.ts`) are committed as the generator writes them, never run
  through Prettier or edited by hand; `pnpm verify` fails when a build changes one against `HEAD`.
