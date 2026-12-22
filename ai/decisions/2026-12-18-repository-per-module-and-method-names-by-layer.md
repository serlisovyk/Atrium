# One repository per module, named after it; the methods of a repository and of a service are named by the layer

Date: 2026-12-18 · Status: accepted (not implemented)

## Context

The review of the API on 2026-12-18 found that the repositories were named after a model
(`AuditEventsRepository`, `RefreshTokensRepository`, `MembershipsRepository`), so a module with two
models had two repositories and a join table had a repository of its own (`TaskLabelsRepository`). A
service method and the repository method under it shared a name in 89 pairs (`findLanguage` twice,
`users` alone has 12), so neither layer said what it was.

## Decision

- One repository per module, `<module>.repository.ts`, `<Module>Repository` (`AuditRepository`,
  `SessionsRepository`, `MembersRepository`, `PasswordResetRepository`). A join table lives in the
  repository of its owner (`task_labels` in `LabelsRepository`); a foreign read forced by a module
  cycle stays in the same repository. The leaf repositories (`access`, `cascade`, `purge`, `trash`)
  stay.
- A repository speaks the language of data: `select`, `count`, `exists`, `insert`, `update`,
  `upsert`, `delete`, `increment`, `lock`. A service speaks the language of the domain (`find`,
  `get`, `list`, `create`, `change`, `remove`, domain verbs) and never reuses a repository prefix.
- The rest of `repository-per-model-access-leaf` stands: not exported, `this.prisma.db` only, the
  service holds the checks, the errors and the transaction.
- The tasks of the stage «Порядок в API» bring the code to this; until each one lands, the old names
  stay in the module it has not touched.

## Consequences

- A repository is found by the module, a method by what it does to the data; a service reads as the
  feature.
- Renaming touches the providers, the injections and the specs that build a service from real
  providers.
- Rejected: keeping a repository per model (a module with three models had three files and no one
  place to look); one prefix vocabulary for both layers (a service then repeats its repository).
