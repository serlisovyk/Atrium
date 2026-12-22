# Who a person is in a workspace and which project they see is read in two leaf services

Date: 2026-12-10 · Status: accepted

## Context

The membership of a user and the visibility of a project were read through Prisma in six places: the
guard behind `@WorkspaceMember`, the real-time gateway, the tasks, the project guests and the invite
preview. The gateway could not call `ProjectsService`, because `ProjectsModule` imports
`RealtimeModule`, so the visibility condition lived in `shared/` as a util with a type of the
tracker domain, and each caller still ran its own queries around it. Five feature modules imported
the whole `ProjectsModule` for two methods.

## Decision

- `WorkspaceAccessModule` (`modules/workspaces/access`) and `ProjectAccessModule`
  (`modules/tracker/projects/access`) are leaves: the first needs `PrismaService`, the second also
  `WorkspaceAccessService`; neither imports `RealtimeModule`, `AuditModule` or a feature module.
  They return a row, `null` or a boolean and throw only the project `404` and `409`.
- `WorkspaceAccessModule` is `@Global()`, like `PrismaModule`: the guard behind `@WorkspaceMember`
  runs in the module of every workspace route, so every one of them would import it.
  `ProjectAccessModule` is a normal module, imported by the modules that need it.
- The guard, `@WorkspaceMember`, `@CurrentWorkspace` and the workspace context types live in
  `modules/workspaces/access` with the service: one folder answers "who is this person in the
  workspace" and a feature imports one path.
- `RealtimeAccessService` is removed: the gateway asks the two services.

## Consequences

- A module that needs "does this user see the project" imports `ProjectAccessModule`, not
  `ProjectsModule`; the condition `toVisibleProjectsWhere` has one home.
- A new query on membership or on project visibility outside the two services is a review finding.
- Rejected: `forwardRef` between `ProjectsModule` and `RealtimeModule` (it hides a dependency that
  points the wrong way and fails at runtime, not at compile time); the condition as a util in
  `shared/` (`shared/` holds code without DI, and the callers kept their own queries); explicit
  imports of `WorkspaceAccessModule` in ten modules (a line in each for a dependency every workspace
  route has).
