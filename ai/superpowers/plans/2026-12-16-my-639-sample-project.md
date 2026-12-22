# Sample project for a new workspace

**Goal:** MY-639. `POST /api/v1/workspaces/:slug/projects/sample`, built through the services of the
tracker modules with the caller's own context. The behavior is in
`specs/2026-12-16-my-639-sample-project.md`.

## Author's answers (issue, 2026-12-16)

1. Path `POST /api/v1/workspaces/:slug/projects/sample`, `owner` and `admin` only.
2. Through the services, never raw inserts. Author's answer on the way to do it: «Сервисы напрямую»:
   the services of the tracker modules by constructor injection, not the seed tooling of
   `scripts/demo`.
3. Key: the first free of `DEMO`, `DEMO2`, `DEMO3`...; if the key schema forbids digits, stop after
   the plan and propose a scheme.
4. Any number of samples, each with a new key; nothing stored about "a sample exists".
5. Texts by the `language` of the caller; the caller is the assignee; the response and the event as
   for a project creation.

## Key scheme (approved by the author: «Да, DEMOA…DEMOZ»)

`projectKeySchema` is `^[A-Z]{2,5}$`: no digits, and the pattern stays: it is the contract of the
web form, of the task key (`KEY-12`) parser of the search and of every URL. So the key is the first
free of `DEMO`, `DEMOA`, `DEMOB`, ... `DEMOZ`: 27 samples per workspace at most. The 28th call is
`409` with the new error code `SAMPLE_KEYS_EXHAUSTED`.

- One query over the 27 candidates finds the taken ones; archived projects hold their key, so theirs
  count as taken. A deleted project is removed for good (the row is deleted), so its key is free
  again.
- The creation takes the free keys in order and goes on to the next one on a key conflict (two calls
  at once).

## Design

- **Module.** `modules/tracker/sample-project`: `SampleProjectModule` (in `TrackerModule`),
  `SampleProjectController` (`workspaces/:slug/projects/sample`, owner and admin),
  `SampleProjectService`, the content in `uk` and `en`, the pure helpers (`toFreeSampleKeys`, the
  due date, the status name).
- **Service.** `SampleProjectService` gets `ProjectsService`, `StatusesService`, `LabelsService`,
  `TasksService` and `UsersService` by constructor injection and calls their existing methods with
  the caller's `WorkspaceContext` and user id: `ProjectsService.create` (default statuses, audit and
  realtime event as for any project), `LabelsService.create`, `TasksService.create` (a closed task
  is created in an open status and then moved with `TasksService.update`, so its history and
  `closedAt` are real), `ProjectsService.open` for the answer. Nothing from `scripts/demo` is used
  or changed: the module never imports `@scripts/*`, there is no registry of people, no clock and no
  `ModuleRef`.
- **Keys.** `ProjectsService.findKeysIn` (one repository query) lists the taken candidates.
- **Contract.** The answer is the existing project response; there is no request body. A new
  `ERROR_CODE`, `SAMPLE_KEYS_EXHAUSTED`.
- **Not atomic, on purpose.** The services publish their realtime and bus events themselves, at
  once, with no after-commit step (`EventEmitter2`, `emit` and `emitAsync` right after the work).
  Inside one `prisma.runTransaction` the nested transactions of the services join it, so the events
  of the project, the labels and every task would be sent before the commit and a rollback could not
  take them back: clients would see a project that never existed. So the creation is not wrapped: a
  failure halfway leaves a part-filled project, which the ordinary deletion removes.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the endpoint, the key picker, the content and the error code, with the unit spec and the
   integration spec written first and seen red.
3. `docs:` README, the map, the rules that list error codes.

## Verification

- The checks of `AGENTS.md`; the integration suite on a throwaway PostgreSQL, and the integration
  spec of the demo seed to show that it is untouched (`git diff main...HEAD -- apps/api/src/scripts`
  is empty).
- By hand with curl on port 15690: the first sample, the second (next key), `401`, `403` for a
  member, `404` for another workspace.
