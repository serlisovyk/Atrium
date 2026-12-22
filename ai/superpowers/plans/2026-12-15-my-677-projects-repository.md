# Repositories in the projects area

**Goal:** MY-677. Behavior does not change, so there is no spec: responses, error codes, isolation
and the order of every transaction stay as they are. `apps/api` only, `tracker/projects`,
`projects/guests`, `projects/access`, `statuses`, `labels`, `sprints`.

**Decisions:** `repository-per-model-access-leaf` (the template and the leaf exception),
`model-owner-services`, `transactions-through-run-transaction`, `leaf-access-services`. Playbook:
`ai/skills/api-repository.md`.

## Author's answers (issue, 2026-12-15)

- The template is the one of MY-675 and MY-676: a repository file holds only its class and queries;
  the `*_SELECT` constants stay in `<module>.constants.ts`, the row and input types in
  `<module>.types.ts`.
- One repository per model, none exported from its module: `ProjectsRepository`,
  `ProjectGuestsRepository` (`tracker/projects`, `projects/guests`), `StatusesRepository`,
  `LabelsRepository` and `TaskLabelsRepository` (`tracker/labels`), `SprintsRepository`. Services of
  a domain use only their own repositories; another module still calls the owner's service.
- `tracker/projects/access` is a leaf and the second reader of `project`: it gets its own
  `ProjectAccessRepository`, exactly as `WorkspaceAccessRepository` (MY-676). The exception is
  already written in the decision record and the playbook, so no new record.
- `taskCounter` and `sprintCounter` (`increment`) move into `ProjectsRepository` unchanged;
  `ProjectsService` keeps `nextTaskNumber`, `nextSprintNumber` and `lock` as one-line layers for the
  other modules.
- The status invariant: both `count` queries and the write stay in one transaction inside one
  service call (`StatusesService.update` and `remove` open `runTransaction`, call the two repository
  counts, then write).
- This is the only task of its batch in `apps/api`.

## Choices made in this plan

- **Method names** say what the query means; two queries of one meaning in a service are one method
  (`StatusesRepository.findMoveTarget` serves the status being deleted and the status to move to;
  `SprintsRepository.findInProject` serves `findOne` and the state check; `countActive` serves
  `hasActive` and `start`).
- **Guests read a project** (`findProject` in `ProjectGuestsService`) through
  `ProjectsRepository.findRefByKey`, a provider of the same module: the project model has one
  repository. `GUEST_PROJECT_SELECT` becomes `PROJECT_REF_SELECT` in `projects.constants.ts` (the
  owner), the row type moves to `projects.types.ts`.
- **A where from a util** (`toVisibleProjectsWhere`) is built inside the repository from the context
  and the user id, so the service never builds a query.
- **Writes keep their shape:** the two writes of a status move (renumber the siblings, then the
  moved status) are two methods (`renumber` without a select, `rerank` with one); a status category
  count is `countOpenExcept` and `countDoneExcept`, as the two queries are today.
- **Types:** `NewProject`, `NewSprint`, `SprintChanges`, `NewLabel`, `LabelChanges`, `NewStatus`,
  `StatusChanges` and the ranked seed type join the `*.types.ts` of their module, built from the
  request types of `@atrium/shared` where they match.
- **Test setup:** a spec that builds a service from real providers adds its repositories
  (`projects.service.spec`, `project-access.service.spec`, `project-guests.service.spec`,
  `statuses.service.spec`, `labels.service.spec`, `sprints.service.spec`, and any spec that builds
  one of these services). No test of a repository.
- **Docs:** the maps (`models.md`, `folders.md`), the playbook only if its wording is wrong after
  this, the index of the plans.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `ProjectsRepository`; `ProjectsService` uses it.
3. `refactor:` `ProjectAccessRepository`; `ProjectAccessService` uses it.
4. `refactor:` `ProjectGuestsRepository`; `ProjectGuestsService` uses it and
   `ProjectsRepository.findRefByKey`.
5. `refactor:` `StatusesRepository`; `StatusesService` uses it.
6. `refactor:` `LabelsRepository` and `TaskLabelsRepository`; `LabelsService` uses them.
7. `refactor:` `SprintsRepository`; `SprintsService` uses it.
8. `docs:` the maps and the index of the plans.

Every code commit builds, and the unit, e2e and integration tests pass before it.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres, and a manual call
of the project routes (list, create with a copied key and a taken key, rename, archive, restore,
delete with a wrong key), the guests, the statuses (add, edit with the category invariant, move,
delete with and without a target), the labels, and the sprints (create, start, a second start,
complete, delete) against a server on its own port, error cases included.
