# Shared schemas: one file per resource

**Goal:** MY-449: in `packages/shared` a schema stops having its own folder
(`schemas/<name>-schema/{<name>.schema.ts, <name>.schema.spec.ts, index.ts}`). A topic keeps
`schemas/<resource>.schemas.ts` with its spec beside it and `types/<resource>.types.ts` with the
`z.infer` types. A pure move: no schema, test or public export changes, so no spec.

## Author's decisions (final, in the issue)

- Layout `<topic>/schemas/<resource>.schemas.ts`; the role folders stay.
- Types stay apart, in `types/<resource>.types.ts`, never in the schema file.
- `constants/` and `utils/<name>/` are untouched; `apps/*` and `packages/ui` keep "a folder per
  unit".

## Rules for the move

- A resource file holds the schemas of one noun the API talks about, with the field schemas it is
  built from. Inside a topic the dependency goes one way: a file imports another as
  `./<resource>.schemas`, never through the barrel.
- `schemas/index.ts` and `types/index.ts` keep exporting exactly the names they export now; a name
  nothing imports stays unexported (the barrel rule of `ai/rules/style.md`).
- The suffix is plural (`.schemas.ts`, `.schemas.spec.ts`): a file now holds several schemas, which
  is the exception `style.md` already makes for `errors.constants.ts`. The rule gets one line for
  `packages/shared`. `.types.ts` stays as it is.
- A spec file is the old specs joined: one `describe` per schema, the tests are copied as they are.
  Only a module-level fixture const (`USER`, `VALID`) that two joined specs both declare is renamed
  or scoped inside its `describe`; no assertion changes.
- Baseline: 49 test files, 449 tests (`pnpm --filter @atrium/shared test`). The file count drops,
  the test count must stay 449.

## Split per topic (approved by the author, 2026-12-06)

One resource per topic unless a second noun clearly exists.

| Topic            | Files in `schemas/` (and the same names in `types/`)                                                                                                                                                                                                                                                                                                                            | Reason                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workspaces`     | `workspace.schemas.ts`: `workspaceRoleSchema`, `workspaceNameSchema`, `workspaceSchema`, `workspaceParamsSchema`, `workspaceResponseSchema`, `workspacesResponseSchema`, create, update, delete, transfer requests; `member.schemas.ts`: `memberRoleSchema`, `memberSchema`, `memberParamsSchema`, `memberResponseSchema`, `membersResponseSchema`, `updateMemberRequestSchema` | Two nouns with their own routes (`/workspaces/:slug`, `.../members`); `member` imports the role from `workspace` one way; transfer acts on the workspace |
| `admin`          | `admin-user.schemas.ts`: all six                                                                                                                                                                                                                                                                                                                                                | Every schema is about the user as the admin sees it; a second file would hold one or two lines                                                           |
| `auth`           | `auth.schemas.ts`: `registerRequestSchema`, `loginRequestSchema`, `authResponseSchema`, `meResponseSchema`; `password.schemas.ts`: `passwordSchema`, `changePasswordRequestSchema`                                                                                                                                                                                              | The password rule is a noun that register and change-password share; `auth` imports it from `password`, never back                                       |
| `invites`        | `invite.schemas.ts`: all eight (`inviteSchema`, params, token params, preview, create request and response, list, accept)                                                                                                                                                                                                                                                       | One noun, one set of routes; the token flow (preview, accept) is the same invite                                                                         |
| `users`          | `user.schemas.ts`: `emailSchema`, `nameSchema`, `languageSchema`, `themeSchema`, `userSchema`                                                                                                                                                                                                                                                                                   | The field schemas exist for `userSchema` and the auth forms; about 25 lines in all                                                                       |
| `errors`         | `error.schemas.ts`: `errorResponseSchema`, `fieldErrorsSchema`; `types/error.types.ts` keeps its four types, `field-issue.types.ts` stays                                                                                                                                                                                                                                       | One envelope; `FieldErrors` is its field half                                                                                                            |
| `account`        | `account.schemas.ts`: both                                                                                                                                                                                                                                                                                                                                                      | One resource                                                                                                                                             |
| `health`         | `health.schemas.ts`                                                                                                                                                                                                                                                                                                                                                             | One resource                                                                                                                                             |
| `password-reset` | `password-reset.schemas.ts`: link response, status response, reset request                                                                                                                                                                                                                                                                                                      | One resource                                                                                                                                             |
| `slugs`          | `slug.schemas.ts`: `slugSchema`                                                                                                                                                                                                                                                                                                                                                 | One resource                                                                                                                                             |

The types follow: `workspace.types.ts` and `member.types.ts` swallow the per-type files
(`workspace-role.types.ts`, `member-role.types.ts`, ...), likewise elsewhere. Cross-topic imports
(`account` and `auth` use `users`, `invites` uses `workspaces`, `workspaces` uses `slugs`) keep
going through the barrel of the topic. A cycle inside a topic shows in the build and the tests.

## Docs in the same change

- `ai/rules/style.md`: one exception for `packages/shared` to "every unit has its own folder" and to
  the singular suffix (schemas: a file per resource, `<resource>.schemas.ts`; types:
  `types/<resource>.types.ts`), phrased so a line for the web feature schemas can sit next to it.
- `ai/rules/architecture.md`: the `errors/` tree in "Folders and indexes".
- `ai/decisions/2026-12-06-shared-schema-file-per-resource.md`: why a file per resource and not a
  folder per unit; rejected: the type next to its schema (one `types/` rule for the repo).
- `ai/map.md`: the shared package paragraph (a schema no longer has a folder); it stays within its
  12 KB limit.
- `README.md`: only if its structure section describes the old layout.

## Tasks

Commits on `my-449-shared-schema-files`; build, typecheck, lint and the whole suite are green at
each.

1. **Docs.** This plan (`docs:`).
2. **Move.** The ten topics to a file per resource: schemas, specs, types, barrels, old folders
   removed (one `refactor:`). The root `src/index.ts` is not edited.
3. **Docs.** The rules, the decision record, the map and the README (`docs:`).

## Verification

- `src/index.ts` has an empty diff; the export names of `dist/index.js` before and after the move
  are listed and compared.
- Vitest in `packages/shared`: 449 tests before and after.
- No `*-schema/` folder is left in `packages/shared/src`.
- The six checks of `AGENTS.md` from the root. No server or browser check: no behavior changes.
