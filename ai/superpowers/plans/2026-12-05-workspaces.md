# Workspaces: create and list

**Goal:** MY-414: the `Workspace` and `Membership` models with their migration, `POST` and
`GET /api/v1/workspaces`, the contract in `packages/shared`, OpenAPI. Behavior: the spec of the same
name.

**Decisions:** a new record, `workspace-slugs`; `own-jwt-auth`, `prisma-orm`,
`api-layout-after-swoosh` and `zod-schemas-in-shared-package` stay as they are.

## Author's decisions (final, 2026-12-05)

- Transliteration: an own table by the official Ukrainian transliteration plus `ы э ъ ё`, no new
  dependency.
- A slug the user set and that is taken is `409` with `SLUG_TAKEN`; a slug built from the name gets
  `-2`, `-3`, ...
- An empty result is `workspace`, with the same suffix rule.
- Slug: lowercase latin, digits, hyphen, no hyphen at the edges, 3 to 48; name 1 to 100.

## Findings

- A built slug shorter than 3 characters (`Я` is `ya`, `ab`) would break the slug format, so it is
  treated like an empty one: `workspace`. The issue does not say; this keeps every stored slug
  valid.
- `ё` has no entry in the official table; it follows `ю`: `yo` at the start of a word, `io` after.
- The suffix is found by trying `-2`, `-3`, ... one insert at a time: the unique constraint is the
  only race-free check, so there is no read before it. The attempts are bounded; past the bound the
  answer is `409` `SLUG_TAKEN`.
- The workspace and its owner's membership are one nested `create`, atomic by itself.
- The guard is global, so the new routes are protected without a decorator. `CurrentUser` and
  `AuthUser` join the index of `modules/auth`, the only way another module may use them.
- Prisma returns `Date`; the service maps `createdAt` to an ISO string, as the schema says.

## Layout

- `packages/shared/src/workspaces/`: `constants` (`WORKSPACE_ROLE`, the lengths, the slug pattern),
  `schemas` (`slugSchema`, `workspaceSchema`, `createWorkspaceRequestSchema`, the two responses),
  `types`. `SLUG_TAKEN` in `errors/constants`.
- `apps/api/prisma/models/{workspace,membership}.prisma`, one migration.
- `apps/api/src/modules/workspaces/`: module, controller, service, dto, swagger, constants, utils
  (`transliterate`, `toSlugBase`, `toSlugCandidate`).
- Tests: `tests/unit/workspaces.utils.spec.ts`, `tests/e2e/workspaces.e2e.spec.ts`,
  `tests/integration/workspaces.integration.spec.ts`.

## Tasks

Commits on `my-414-workspaces`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The workspace schemas and `SLUG_TAKEN` in `packages/shared`, the two locale lines
   of `apps/web` (`feat:`). Test first: the schemas.
3. **Slug.** `transliterate`, `toSlugBase`, `toSlugCandidate` (`feat:`). Test first: Cyrillic,
   spaces, an empty result, the suffix, the length cut.
4. **Models and endpoints.** The Prisma models and migration, `WorkspacesModule`, the endpoints,
   OpenAPI (`feat:`). Test first: the e2e on a stubbed database (`401`, `400`, `409`, the creator is
   the owner, another user's workspace is not listed) and the integration test on PostgreSQL.
5. **Docs.** The decision record and its index line, `ai/map.md`, `README.md`, the error codes in
   `ai/rules/api.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand, on my own server and throwaway Postgres:
register, create `Мій простір`, the same name again, a taken own slug, a bad slug and name, no
token, the list as two users.
