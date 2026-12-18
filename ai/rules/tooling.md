# Tooling Rules

- Package manager: `pnpm` (workspaces), never npm or yarn; the version is pinned in
  `packageManager`; keep `pnpm-lock.yaml`, no other lockfile. Node 24 or newer.
- Packages: `@atrium/shared`, `@atrium/api`, `@atrium/web`; an app depends on a package through
  `workspace:*`.
- TypeScript stays on 6.0.x until `typescript-eslint` supports a newer one. The strict flags live in
  `tsconfig.base.json`; every package extends it.
- Tooling configs live once in the repo root: ESLint flat config, Prettier (`.prettierrc`),
  Stylelint (`stylelint-config-standard`). `pnpm format` applies Prettier.
- Pre-commit: Husky runs lint-staged (`.lintstagedrc.json`): ESLint, Stylelint and Prettier on
  staged files; fix what it reports.
