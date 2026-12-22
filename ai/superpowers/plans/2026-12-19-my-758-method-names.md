# Method names by layer, checked by ESLint

**Goal:** MY-758. The decision `2026-12-18-repository-per-module-and-method-names-by-layer` made the
names of repository and service methods differ by layer; this brings the code to it and makes ESLint
hold it. Behavior does not change, so there is no spec. The author's answer (2026-12-19): the rename
is mechanical, only the prefix changes.

## Rules

- A repository method starts with `select`, `count`, `exists`, `insert`, `update`, `upsert`,
  `delete`, `increment` or `lock`: `find…` becomes `select…`, `create…` becomes `insert…`, `has…` /
  `is…` become `exists…`, `set…` / `mark…` / `clear…` become `update<Field>…` (`markRead` is
  `updateReadAt`, `markRotated` is `updateRotatedAt`).
- A service method starts with none of them: `delete…` becomes `remove…`, `update` becomes `change`,
  `count…` becomes `get…Count`, `exists` becomes `is…`; `find`, `get`, `list`, `create` stay.
  Private methods follow the same rules.

## Not mechanical

- `MembersRepository`: `promoteToOwner`, `demoteOwner` and `changeRole` become one
  `updateRole(workspaceId, userId, from, to)`, a compare-and-set that returns whether a row changed;
  the service methods `promoteToOwner` and `demoteOwner` stay as domain verbs (promote reads the
  current role in the same transaction first). `addOwner` is `insertOwner`, `join` is
  `insertMember`.
- `InvitesRepository`: `markUsed` is `incrementUsedCount`; its two private where-builders move to
  `invites.utils.ts`.
- `TaskCascadeRepository`, `TaskWatchersRepository`, `SprintsRepository`, `TasksRepository`: the
  `mark…` / `set…` / `clear…` verbs become `update<Field>…` (`clearSprint` is `updateSprintToNull`,
  `markActive` is `updateStateToActive`).
- `LabelsRepository.replaceOfTask` and `TaskTemplatesRepository.replaceOfTemplate` become
  `updateOfTask` and `updateOfTemplate`; the `sum…` methods of `TimeEntriesRepository` become
  `selectSum…`.
- `ProjectsRepository.findGuestsOfProject` (MY-757) is `selectGuestsOfProject`.
- Services: `ProjectsService.lock` becomes `takeLock`; `update` is `change` in nine services;
  `UsersService.exists` is `isKnown`; `RedisCounterService.delete` is `remove`.

## Commits

One `refactor:` per group (identity, workspaces, tracker, the rest: notifications, saved, common),
then the ESLint rule, then `docs:` (`ai/rules/architecture/api.md`, `api-modules.md`, the skills
`api-repository`, `api-endpoint`, `scheduled-job`, the decision's status). Every commit builds and
passes the API unit tests.

## Tests and verification

The rule is shown failing on a sample file by running ESLint on it (the repo has no lint-rule
tests): `findX` in a repository and `deleteX` in a service. The checks of `AGENTS.md`, the
integration suite on throwaway containers, curl of a handful of touched endpoints with their error
cases.
