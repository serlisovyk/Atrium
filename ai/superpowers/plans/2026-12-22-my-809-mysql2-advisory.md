# The high advisory in mysql2

MY-809. `pnpm audit:deps` fails on `mysql2` <= 3.24.6 (GHSA-f763-mv98-7rv9, SQL injection under
`NO_BACKSLASH_ESCAPES`), fixed in 3.25.0, so the `audit` job of CI is red on every push. No spec: no
behavior changes.

## Choice

- `mysql2` comes only through `@prisma/client` > `prisma`, which pins it: 7.10.1, the newest 7.x,
  pins 3.24.4, and 8.0 is a release candidate. So an entry in `overrides` of `pnpm-workspace.yaml`,
  next to the one of `effect`: `mysql2@<3.25.0` to `^3.25.0`.
- Not an ignored GHSA, although Atrium never connects to MySQL: a fixed version exists
  (`ai/rules/security/auth-and-input.md`).
- The entry is dropped once `prisma` pins 3.25.0 or newer.

## Steps (commits)

1. `docs:` this plan.
2. `build:` the override and the lockfile.

## Verification

`pnpm audit:deps`; `prisma generate`; `prisma migrate deploy` on an empty database and the whole
integration suite; `pnpm verify`.
