---
name: api-endpoint
description: Add an endpoint or a module to the API, from the shared contract to the manual check. Use when a task adds a new endpoint, route or API module.
---

# Add an API endpoint or module

The path of a new route, from nothing to a checked endpoint. What must hold is in the rules each
step names: `ai/rules/api.md`, `ai/rules/architecture/api.md`, `ai/rules/security/`,
`ai/rules/database.md`, `ai/rules/testing/`. The module to copy: `modules/activity/saved`
(controller, swagger, service, the repository, the listeners of lost access); with workspace routes
and bus events: `tracker/tasks/comments`. Do not copy the list of `GET /saved`: it is unpaged by its
spec, a new list is paged through `pagination` of `packages/shared` (`ai/rules/api.md`).

1. **Where it lives.** In the module that owns the model the route reads or writes
   (`ai/map/api/models.md`), not the one its path names: a route over another module's resource is a
   sub-feature of the owner (decision `api-subfeatures-in-the-parent-folder`;
   `workspaces/members/project-members` serves `.../projects/:key/members`). A new feature is a
   folder of its group (`ai/rules/architecture/api.md`, API layers). A part with a route prefix or a
   provider of its own is a folder inside its feature (`invites/invite-link/`); one more endpoint of
   a tag is a method of the controller that has the tag, not a controller of its own. A schema
   change (a table, a column, an enum value) first goes through `ai/skills/prisma-migration.md`.
2. **The contract in `packages/shared`.** The schemas of the params, the query, the body and the
   response in the topic's `schemas/<resource>.schemas.ts`, the `z.infer` types in `types/`, the
   limits in `constants/` (decision `shared-schema-file-per-resource`; `ai/rules/api.md`,
   Validation); a pure function both apps use is a `utils/<name>/` of the topic. Its spec beside it
   first: what it accepts and what it rejects. Export through the indexes of the role, the topic and
   `src/index.ts`, then `pnpm --filter @atrium/shared build`: the API reads the built package. A new
   error code goes into `ERROR_CODE` first, with its key in both web locales (`ai/rules/i18n.md`,
   Forms and errors).
3. **The test first** (`ai/rules/testing/`). An e2e spec per route or endpoint group in
   `tests/e2e/<group>/<feature>/`, over the fake Prisma (`createTestApp`, `seed`, `requests` of
   `tests/support/`; its route is one line in `support/http/api-routes.ts`). The cases of
   `what-to-test.md`: the happy path with the body parsed by the shared schema; `401` without a
   token; `400` for each input that fails its schema, with `details`; `404` for a record of another
   user or workspace and for a project a guest was not added to (the isolation test); `403` for a
   role the route does not allow; `409` for a conflict; `429` when limited. What the fake cannot
   prove (raw SQL, a constraint or a trigger, a transaction) gets an integration spec in
   `tests/integration/`. Seen failing, then committed with the code (`ai/rules/git.md`).
4. **The controller** (`<name>.controller.ts`, input DTOs in `<name>.dto.ts` from `createZodDto`):
   thin. A workspace route is under `workspaces/:slug` with `@WorkspaceMember(...roles)` and reads
   `@CurrentWorkspace()` (`ai/rules/security/isolation-and-realtime.md`, Workspace routes);
   `@CurrentUser()` for the caller; `@HttpCode` for a `204`; `@RateLimit` only when the route asks
   (`ai/rules/api.md`, Rate limits).
5. **The OpenAPI decorators** (`<name>.swagger.ts`): a tag decorator for the controller and one per
   route, with `ApiOperation`, `ApiParam` per path parameter, `ZodResponse` per success status and
   every error status the route answers, `ErrorResponseDto` as the type (`ai/rules/api.md`,
   Responses; `RateLimitDocs` of `common/throttler` for `429`). The path parameters and answers
   other modules repeat (`SLUG_PARAM`, `KEY_PARAM`, `TASK_NUMBER_PARAM`, `UNAUTHORIZED_DESCRIPTION`,
   ...) come from `@shared/constants`; a file declares only the constants of its own routes.
6. **The service** (`<name>.service.ts`): plain values in, plain data out. Access through the leaf
   services (`WorkspaceAccessService`, `ProjectAccessService`: `findVisible`, `canSee`), a write
   into a project through `ProjectAccessService.findForWrite` (`ai/rules/api.md`, Errors), another
   module's data through its owner service; failures are NestJS HTTP exceptions, their messages in
   `<name>.constants.ts`. Its methods are named `find`, `get`, `list`, `create`, `change`, `remove`
   or a verb of the feature, never with a repository prefix (`select`, `update`, `delete`: ESLint).
7. **The repository** (`<module>.repository.ts`, names and methods by
   `ai/rules/architecture/api-modules.md`; ESLint requires a prefix of data on every method): the
   queries by `ai/rules/database.md`, the `*_SELECT` constants and row types beside it; the shape is
   the one of `ai/skills/api-repository.md`, built new instead of moved.
8. **The module and `index.ts`.** The module lists the controller and the providers and imports the
   owner and leaf modules it calls; it exports only the service other modules call. `index.ts`
   exports the module, that service and the payload types. Register the module in its group module
   (a top-level one in `AppModule`). `pnpm lint:fix` orders the imports (decision
   `api-import-order-utils-after-swagger`).
9. **The bus event and its listeners**, when others see the change (`ai/rules/api.md`, An event
   after saving; `ai/rules/architecture/api-events.md`): a `<NAME>_BUS_EVENT` in
   `shared/constants/bus-events.constants.ts`, its payload and a line of `BusEventMap`
   (`shared/types`), a listener in `realtime/listeners/` with the socket event and its schema in the
   `realtime` topic of `@atrium/shared`, a lost access through `revokeWorkspaceAccess` or
   `revokeProjectAccess`. A module that keeps data per person removes it on lost access with its own
   `listeners/`, registered in its own module (`saved`); a notification is a new type and a listener
   (decision `notifications-through-a-queue`). A step after the save never fails the saved request
   (`ai/skills/self-review.md`, Real-time). Tests: a `bus-events.e2e.spec.ts` with `spyOnBus`, the
   socket in `tests/integration/realtime-events/`.
10. **The audit or the task history**, when the change needs one: an account, role, project or
    workspace change is an audit event (`ai/rules/security/invites-admin-roles.md`), a task field a
    history event (decision `task-history-apart-from-audit`), both in the transaction of the change.
11. **The MCP tools** of the module, when a user does the thing by hand: `<module>.mcp.ts`, a
    provider beside the controller that calls the same service, the user from `getMcpUserId`, and
    `<module>.tools.ts` with one `Tool(...)` decorator per tool (the `scopes` of the module);
    `account.mcp.ts` is the model, its test is in the e2e folder of the module. Never what decision
    `mcp-endpoint` forbids.
12. **Docs**, in the `docs:` commit: the line of the module in `ai/map/api/folders/`, the owner of a
    new model in `ai/map/api/models.md`, the README only for what a user sees (`ai/rules/docs.md`).
    Endpoints are not listed: OpenAPI has them.
13. **Check.** The checks of `AGENTS.md`; the manual API check
    (`ai/rules/testing/manual-api-check.md`): each route with curl, the happy path and every error
    status of its swagger, and `/openapi.json` shows them; the integration suite
    (`pnpm --filter @atrium/api test:integration`) on the same throwaway database after
    `prisma migrate deploy`; then `ai/skills/self-review.md`.
