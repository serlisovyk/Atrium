# Default statuses in the author's language

**Goal:** MY-654. Behavior is in `../specs/2026-12-12-my-654-default-statuses-language.md`.

**Decisions:** `model-owner-services` (another module's data goes through its owner service).

## Author's answers (issue, 2026-12-12)

1. Ukrainian names exactly: «Беклог», «До виконання», «В роботі», «На перевірці», «Готово»,
   «Скасовано»; English stay. Same categories, colors and order.
2. Both sets live in `packages/shared`, keyed by the language values `uk` / `en` (the web shows the
   same list in a hint in MY-655). The API reads the author's language through `UsersService`.
3. Existing projects do not change; `copyStatusesFrom` copies as before.

## Choices made in this plan

- **Shared constant.** `DEFAULT_STATUSES` (a record `Language` to the six seeds) in
  `packages/shared/src/statuses`, replacing the English-only constant of `apps/api`; a `Language`
  type is exported next to `LANGUAGES`.
- **The reader.** `UsersService.findLanguage(id, client)` returns the language of the account;
  `ProjectsModule` imports `UsersModule`. `ProjectsService.create` reads it inside the transaction,
  only when `copyStatusesFrom` is absent, and passes it to
  `StatusesService.createDefaults(projectId, language, client)`, which picks the set.
- **A missing user** (deleted between the token check and the read) falls back to
  `DEFAULT_LANGUAGE`.

## Changes

- `packages/shared`: `DEFAULT_STATUSES`, `Language`.
- `apps/api`: `UsersService.findLanguage`, `StatusesService.createDefaults(language)`,
  `ProjectsService.create`, `ProjectsModule`; the English-only constant is removed; the OpenAPI
  description of the create endpoint.
- Docs: `ai/map/api/folders.md` line of `tracker/projects/` if it is wrong afterwards.
- No web change.

## Tests (first, seen red)

- Unit: `createDefaults` gives the Ukrainian set for `uk` and the English for `en`; `findLanguage`
  of `UsersService`.
- Shared: both sets have equal categories, colors and order.
- E2E: a project created by an author with `uk` and with `en` gets its set; `copyStatusesFrom` still
  copies; the existing tests that expect English names for a default-language account are updated.

## Verification

The six commands of `AGENTS.md`; by hand with curl on an own server and database: a `uk` and an `en`
author (language changed through `PATCH /api/v1/account`), `copyStatusesFrom`, validation error,
401, 404, a foreign workspace; the local demo seed run against the own server.
