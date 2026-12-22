# The cascade leaf writes `task` through its own repository

Date: 2026-12-15 · Status: accepted

## Context

`repository-per-model-access-leaf` lets a leaf that reads a model it does not own have its own small
repository, and says the owner repository keeps the writes. `tasks/cascade` is a leaf
(`leaf-access-services`) that makes the bulk `task` writes a status, a sprint or a member change
causes. `tasks` imports `cascade`, so `cascade` calling `TasksService` or `TasksRepository` would be
a module cycle (and the repository is not exported).

## Decision

- `TaskCascadeRepository` (`tasks/cascade`) holds the `task` queries of the cascade, writes
  included, and is not exported. `cascade` still imports only `tasks/history`, with no `forwardRef`.
- It holds only what the cascade needs; every other `task` query stays in `TasksRepository`.
- The rest of `repository-per-model-access-leaf` stands: the owner repository keeps its own reads
  and writes, a leaf repository exists only where calling the owner would be a cycle.

## Consequences

- The task writes live in two repositories; a change of the `task` model touches both.
- Rejected: `cascade` calling `TasksService` (a module cycle); exporting `TasksRepository` (it
  brings back the reads that `transactions-through-run-transaction` removed); moving `cascade` into
  the tasks module (it is shared with `statuses`, `sprints` and `members`, which would then import
  the whole tasks module).
