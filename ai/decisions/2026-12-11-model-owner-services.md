# A model is read and written only through the service of its owner

Date: 2026-12-11 · Status: superseded by 2026-12-14-transactions-through-run-transaction.md

## Context

Services reached into the tables of other modules: tasks read statuses and labels and bumped the task counter of a
project, statuses moved and closed tasks, the feed read events and comments, workspaces and invites wrote
memberships, project creation seeded statuses and labels, and the password reset read users. A change to a table
meant a search through the whole API, and the rules of a model (a status of the project, the closed date of a task)
lived in several places.

## Decision

- Every Prisma model has one owner module (the table in `ai/map/api.md`); only its services query it. The access
  leaves (`leaf-access-services`) stay the second readers of membership and project visibility.
- Another module calls a method of the owner's service. The method takes the caller's transaction client as its last
  parameter (`this.prisma` by default), so a change stays one transaction.
- An owner's method returns a row, `null` or a boolean, and the caller throws its own error; `TasksService.findId`
  throws the task `404`, the one answer every caller gives.
- Allowed in a query of one's own model: a relation filter and a nested `select`. Not allowed: a nested write into
  another model, so a workspace and its owner membership are two statements.
- The task writes that a status or a member change causes live in the leaf `tasks/cascade` (`TaskCascadeService`),
  which imports only `tasks/history`: statuses, project guests and members call it, and it needs none of them.

## Consequences

- A query on a foreign model is a review finding; a module that needs one adds a method to the owner.
- Modules import more modules: `TasksModule` imports projects, statuses and labels; `WorkspacesModule` imports
  members and projects. No edge leads back, so there is no `forwardRef`.
- Rejected: a repository layer (`scope.md`); one service for every task write (statuses and members would import
  `TasksModule`, which imports both of them back); internal events instead of calls (MY-574, MY-575).
