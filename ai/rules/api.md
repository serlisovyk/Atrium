# API Rules

The contract every endpoint keeps: validation, errors and responses. Why: decisions
`rest-and-openapi` and `zod-schemas-in-shared-package`. Layers: `ai/rules/architecture/`.

## Validation

- Every endpoint declares its input with zod schemas from `@atrium/shared`: `params`, `query` and
  `body`, whichever it reads. Nothing reaches a service unvalidated.
- A schema lives in `packages/shared`, in the folder of its topic, and is exported from the package
  entry. The web app validates its forms and the API's answers with the same schemas.
- The schemas reach NestJS and OpenAPI through `nestjs-zod`; no `class-validator` DTO and no second
  description of the same shape.
- A schema lists exactly the fields a client may send. An `id`, an owner and timestamps are never
  accepted from a client.
- Strings have a maximum length, numbers a range, lists a page limit; formats use zod's own
  (`email`, `uuid`, ISO dates) instead of hand-written regexes.
- A paged list builds its query on `pageQuerySchema` (or `createPageQuerySchema(pageSizeDefault)`
  for its own default) and its answer on `pageMetaSchema`, both from `pagination` in
  `packages/shared`: no list declares its own `page`, `pageSize` or `total`.
- Types come from the schemas (`z.infer`), never as a second hand-written interface.

## Responses

- Every endpoint declares a response schema per status code it answers, and a summary and a tag: the
  OpenAPI document is generated from them. Swagger UI is at `/docs`, the document at
  `/openapi.json`.
- The public API lives under `/api/v1`, the system endpoints included; `/docs` and `/openapi.json`
  stay outside it.
- `GET /api/v1/health` checks the database (`SELECT 1`) and Redis (`PING`): `200` when both answer,
  `503` `SERVICE_UNAVAILABLE` when not (decision `health-checks-database-and-redis`). An
  unauthenticated endpoint tells nothing about the setup: no version, environment, host or
  connection details.
- The OpenAPI decorators of a module's routes live in its `<name>.swagger.ts` as one decorator per
  route (`SystemHealthDocs()`), built with `applyDecorators` from `ApiOperation` and `ZodResponse`.
  An error status the route answers on purpose is documented too, with `ErrorResponseDto` from
  `@common/errors` (`ApiServiceUnavailableResponse({ type: ErrorResponseDto })`).
- The MCP tool decorators of a module live in its `<name>.tools.ts` as one function per tool
  (`AccountGetTool()`, built with `Tool` of `@nestjs/mcp`: name, description for the model,
  `scopes`, input schema); `<name>.mcp.ts` holds only the class, its methods and the service calls.
  A writing tool that only adds or restores sets `destructiveHint: false`: MCP takes a writing tool
  without the hint for destructive.
- Decorators a route always needs together are one decorator built with `applyDecorators`: a guard
  and the metadata it reads (`@RateLimit(options)`, `@WorkspaceMember(...roles)`). A controller
  never stacks `@UseGuards` with that metadata itself.
- Status codes: `200` read or update, `201` create, `204` delete with no body, `400` a malformed
  body or input that fails its schema, `401` no or bad token, `403` a member whose role the route
  does not allow, `404` a missing record or one of another user or workspace, `409` conflict, `429`
  a client over a rate limit, `503` a dependency the API needs is down.
- **An event after saving.** A service that changes data emits the event of the change as the
  statement after the `await` of the write or its `runTransaction`, never inside the callback and
  never before the commit, and a listener in `realtime/listeners/` sends it through
  `RealtimeService` (`ai/rules/architecture/api-events.md`). It carries the entity it already built
  for the response, nothing when nothing changed and nothing for a failed request; a failed send is
  logged and never fails the request. The payload carries `originId`, the `X-Tab-Id` of the request
  (decision `realtime-events-after-saving`); a change that touches many rows sends `project:resync`.
  A new module sends its own events the same way, with their schemas in `@atrium/shared`.
- A response carries only public fields: never a password hash, a token hash or data of a workspace
  the caller does not belong to.
- Dates go out as ISO 8601 strings; JSON keys are camelCase.

## Errors

- Every error is answered in one envelope by the global error filter:

  ```json
  {
    "error": {
      "code": "VALIDATION_FAILED",
      "message": "Invalid request data",
      "details": { "email": "INVALID_EMAIL" }
    }
  }
  ```

- `code` is `UPPER_SNAKE_CASE` and stable: the web app branches on it, never on `message`. `details`
  is optional and only for field-level information: an object from a field name (a dotted path when
  nested) to its field error code (`FIELD_ERROR_CODE` of `@atrium/shared`: `REQUIRED`, `TOO_SHORT`,
  `TOO_LONG`, `INVALID_EMAIL`, `INVALID`, `EMAIL_TAKEN`, `SLUG_TAKEN`, `KEY_TAKEN`, `NAME_TAKEN`,
  `WRONG_PASSWORD`, `MISMATCH`), never to English text. A failed validation fills it from the first
  zod issue of each field through `toFieldErrorCode`; a service that blames a field throws with the
  code in `details`: `ConflictException` for a taken email, `BadRequestException` for a wrong
  current password.
- The codes are the `ERROR_CODE` constant of `@atrium/shared`: `VALIDATION_FAILED`, `BAD_REQUEST`,
  `UNAUTHORIZED`, `FORBIDDEN`, `OWNER_CANNOT_LEAVE`, `NOT_A_GUEST`, `INVALID_CREDENTIALS`,
  `CANNOT_BAN_SELF`, `CANNOT_BAN_SERVER_ADMIN`, `PROJECT_ARCHIVED`, `STATUS_REQUIRED`,
  `INVALID_PARENT`, `PARENT_IN_TRASH`, `INVALID_ASSIGNEE`, `NOT_FOR_SUBTASK`, `SPRINTS_DISABLED`,
  `SPRINT_STATE`, `SPRINT_ALREADY_ACTIVE`, `SAMPLE_KEYS_EXHAUSTED`, `TASK_LINKS_LIMIT`,
  `TASK_ATTACHMENTS_LIMIT`, `TASK_EDIT_CONFLICT`, `LABELS_LIMIT`, `STATUSES_LIMIT`, `SPRINTS_LIMIT`,
  `TASK_TEMPLATES_LIMIT`, `PROJECT_GUESTS_LIMIT`, `PROJECTS_LIMIT`, `WORKSPACE_MEMBERS_LIMIT`,
  `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `SERVICE_UNAVAILABLE`, `INTERNAL`. A new code is
  added there first. A status has one default code in `STATUS_TO_ERROR_CODE`
  (`common/errors/errors.constants.ts`); a service that needs another code of the same status passes
  `code` in the exception's response object, as `INVALID_CREDENTIALS` does for `401`.
- An archived project is read-only. Every write into a project or its content (tasks, comments,
  time) first calls `ProjectAccessService.findForWrite`: `404` when the caller may not see the
  project, `409` `PROJECT_ARCHIVED` when it is archived. It is a service method, not a guard; reads
  never call it.
- A service throws NestJS's own HTTP exceptions (`NotFoundException`, `ConflictException`, …), never
  a home-made error class; a controller never builds an error response.
- `AllExceptionsFilter` (`common/errors`) maps the status of every HTTP exception, and of every
  client error the body parser exposes (`413`, `415`), to its code, so an unknown route or a
  malformed body looks the same as any other error. A `4xx` without a code of its own keeps its
  status and gets `BAD_REQUEST`: a client error is never a `500` and never logged as one.
- A failed MCP tool passes through the filter: the library answers the model with the message of an
  HTTP exception, and `Internal server error` for anything else, which the filter logs.
- Anything else is answered as `500` `INTERNAL` with a fixed message: no stack and no original
  message reach the client.

## Job results

- A job of a BullMQ queue returns `{ summary: string, counts: Record<string, number> }` (`JobResult`
  of `@atrium/shared`): a sentence for a person and the numbers behind it, keyed by what was
  counted. The processor builds it from the area service's counts; the server admin reads the last
  one from the list of jobs (`GET /admin/jobs`), so a new job returns the same shape and a failure
  is thrown, never returned.

## Rate limits

- A route is limited only when it asks: `@RateLimit(options)` of `common/throttler`, with the limit
  and the window as named constants of its module. There is no global guard (decision
  `rate-limits-in-redis-fail-open`).
- Over the limit the answer is `429` `TOO_MANY_REQUESTS` with `Retry-After` in seconds; the route
  documents it with `ApiTooManyRequestsResponse({ type: ErrorResponseDto })`.
- A limit counts per client address (`request.ip`) in Redis, so it survives a restart and is shared
  by instances; with `TRUST_PROXY` set the address is read from `X-Forwarded-For`. When Redis is
  down the limits are not applied, and the error is logged: fail open (decision
  `rate-limits-in-redis-fail-open`).
